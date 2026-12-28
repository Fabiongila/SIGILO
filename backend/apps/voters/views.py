import csv
import io
from datetime import timedelta

from django.db import IntegrityError, transaction
from django.db.models.functions import Upper
from django.conf import settings
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.response import Response

from apps.accounts.permissions import RolePermission
from apps.audit.models import AuditEvent
from apps.biometrics.models import BiometricSession
from apps.voters.models import Voter
from apps.voters.serializers import VoterSerializer


MAX_IMPORT_BYTES = 5 * 1024 * 1024
MAX_IMPORT_ROWS = 5000
CSV_FIELDS = {
    "registration_number",
    "full_name",
    "date_of_birth",
    "sex",
    "province",
    "municipality",
}


class VoterViewSet(viewsets.ModelViewSet):
    serializer_class = VoterSerializer
    permission_classes = [RolePermission]
    queryset = Voter.objects.order_by("registration_number")
    search_fields = ("registration_number", "full_name", "province", "municipality")
    ordering_fields = ("registration_number", "full_name", "created_at")

    def perform_create(self, serializer):
        with transaction.atomic():
            voter = serializer.save()
            session = BiometricSession.objects.create(
                voter=voter,
                created_by=self.request.user,
                expires_at=timezone.now() + timedelta(
                    seconds=settings.BIOMETRIC_SESSION_TTL_SECONDS
                ),
            )
            AuditEvent.objects.create(
                event_type="citizen_registered",
                session=session,
                actor=self.request.user,
            )
            AuditEvent.objects.create(
                event_type="biometric_session_created",
                session=session,
                actor=self.request.user,
            )

    def destroy(self, request, *args, **kwargs):
        voter = self.get_object()
        voter.is_active = False
        voter.save(update_fields=("is_active", "updated_at"))
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(
        detail=False,
        methods=("post",),
        parser_classes=(MultiPartParser, FormParser),
        url_path="import-csv",
    )
    def import_csv(self, request):
        uploaded_file = request.FILES.get("file")
        if uploaded_file is None:
            return Response({"error": "Envie o ficheiro no campo 'file'."}, status=400)
        if uploaded_file.size > MAX_IMPORT_BYTES:
            return Response({"error": "O ficheiro excede o limite de 5 MB."}, status=413)

        try:
            text = uploaded_file.read().decode("utf-8-sig")
        except UnicodeDecodeError:
            return Response({"error": "O CSV deve estar codificado em UTF-8."}, status=400)

        reader = csv.DictReader(io.StringIO(text))
        headers = set(reader.fieldnames or ())
        if not {"registration_number", "full_name"} <= headers:
            return Response(
                {"error": "O CSV deve conter as colunas registration_number e full_name."},
                status=400,
            )
        if headers - CSV_FIELDS:
            return Response(
                {"error": "O CSV contém colunas não suportadas.", "columns": sorted(headers - CSV_FIELDS)},
                status=400,
            )

        rows = []
        errors = []
        seen_registration_numbers = set()
        for line_number, row in enumerate(reader, start=2):
            if line_number - 1 > MAX_IMPORT_ROWS:
                return Response({"error": "O CSV excede 5000 registos."}, status=413)
            data = {field: (row.get(field) or "").strip() for field in headers}
            number = data.get("registration_number", "").upper()
            if not number:
                errors.append({"line": line_number, "error": "registration_number é obrigatório."})
                continue
            if number in seen_registration_numbers:
                errors.append({"line": line_number, "error": "Número de registo repetido no ficheiro."})
                continue
            seen_registration_numbers.add(number)
            serializer = self.get_serializer(data=data)
            if serializer.is_valid():
                rows.append(serializer.validated_data)
            else:
                errors.append({"line": line_number, "errors": serializer.errors})

        if errors:
            return Response({"errors": errors}, status=status.HTTP_400_BAD_REQUEST)
        if not rows:
            return Response({"error": "O CSV não contém registos."}, status=400)

        registration_numbers = [row["registration_number"] for row in rows]
        existing_numbers = set(
            Voter.objects.annotate(normalized_number=Upper("registration_number"))
            .filter(normalized_number__in=registration_numbers)
            .values_list("normalized_number", flat=True)
        )
        if existing_numbers:
            return Response(
                {
                    "error": "Um ou mais números de registo já existem.",
                    "registration_numbers": sorted(existing_numbers),
                },
                status=status.HTTP_409_CONFLICT,
            )

        try:
            with transaction.atomic():
                voters = [Voter(**row) for row in rows]
                Voter.objects.bulk_create(voters)
                sessions = [
                    BiometricSession(
                        voter=voter,
                        created_by=request.user,
                        expires_at=timezone.now() + timedelta(
                            seconds=settings.BIOMETRIC_SESSION_TTL_SECONDS
                        ),
                    )
                    for voter in voters
                ]
                BiometricSession.objects.bulk_create(sessions)
                AuditEvent.objects.bulk_create([
                    AuditEvent(
                        event_type="citizen_registered",
                        session=session,
                        actor=request.user,
                    )
                    for session in sessions
                ])
                AuditEvent.objects.bulk_create([
                    AuditEvent(
                        event_type="biometric_session_created",
                        session=session,
                        actor=request.user,
                    )
                    for session in sessions
                ])
        except IntegrityError:
            return Response(
                {"error": "Conflito ao guardar os registos; nenhum eleitor foi importado."},
                status=status.HTTP_409_CONFLICT,
            )

        return Response(
            {"created": len(voters)},
            status=status.HTTP_201_CREATED,
        )
