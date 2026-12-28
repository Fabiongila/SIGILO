"""Compatibility endpoint for creating a voter and pending biometric session."""
from datetime import timedelta

from django.conf import settings
from django.db import IntegrityError, transaction
from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from apps.accounts.permissions import RolePermission
from apps.audit.models import AuditEvent
from apps.biometrics.models import BiometricSession
from apps.biometrics.serializers import BiometricSessionSerializer
from apps.voters.serializers import VoterSerializer


@api_view(("POST",))
@permission_classes((RolePermission,))
def enroll_voter(request):
    """Legacy URL now creates only personal data and a PENDING session.

    Sensor data must arrive later through the per-device completion endpoint.
    """
    payload = request.data
    if not isinstance(payload, dict) or set(payload) != {"person"}:
        return Response(
            {"error": "Envie apenas 'person'. A biometria é concluída pelo dispositivo."},
            status=status.HTTP_400_BAD_REQUEST,
        )
    allowed_fields = {
        "registration_number", "full_name", "date_of_birth", "sex",
        "province", "municipality",
    }
    if not isinstance(payload["person"], dict) or set(payload["person"]) - allowed_fields:
        return Response(
            {"error": "person contém campos não suportados."},
            status=status.HTTP_400_BAD_REQUEST,
        )
    serializer = VoterSerializer(data=payload["person"])
    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    try:
        with transaction.atomic():
            voter = serializer.save()
            session = BiometricSession.objects.create(
                voter=voter,
                created_by=request.user,
                expires_at=timezone.now() + timedelta(
                    seconds=settings.BIOMETRIC_SESSION_TTL_SECONDS
                ),
            )
            AuditEvent.objects.bulk_create([
                AuditEvent(event_type="citizen_registered", session=session, actor=request.user),
                AuditEvent(event_type="biometric_session_created", session=session, actor=request.user),
            ])
    except IntegrityError:
        return Response(
            {"error": "Já existe um cidadão com este número de registo ou sessão activa."},
            status=status.HTTP_409_CONFLICT,
        )
    return Response(
        {
            "voter": VoterSerializer(voter).data,
            "biometric_session": BiometricSessionSerializer(session).data,
        },
        status=status.HTTP_201_CREATED,
    )
