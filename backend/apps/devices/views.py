import hashlib
import secrets

from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from apps.accounts.permissions import RolePermission
from apps.audit.models import AuditEvent
from apps.devices.models import Device
from apps.devices.serializers import DeviceSerializer


class DeviceViewSet(viewsets.ModelViewSet):
    queryset = Device.objects.order_by("name")
    serializer_class = DeviceSerializer
    permission_classes = [RolePermission]
    search_fields = ("id", "name")
    ordering_fields = ("name", "last_seen_at", "created_at")

    def get_permissions(self):
        if self.action in {"next_session", "complete_session", "fail_session"}:
            return [AllowAny()]
        return super().get_permissions()

    def destroy(self, request, *args, **kwargs):
        device = self.get_object()
        device.is_active = False
        device.save(update_fields=("is_active",))
        AuditEvent.objects.create(
            event_type="device_revoked",
            device_id=device.id,
            actor=request.user,
        )
        return Response(status=status.HTTP_204_NO_CONTENT)

    def perform_create(self, serializer):
        device = serializer.save()
        AuditEvent.objects.create(
            event_type="device_registered",
            device_id=device.id,
            actor=self.request.user,
        )

    @action(detail=True, methods=("post",), url_path="rotate-token")
    def rotate_token(self, request, pk=None):
        device = self.get_object()
        token = secrets.token_urlsafe(32)
        device.polling_token_hash = hashlib.sha256(token.encode("utf-8")).hexdigest()
        device.is_active = True
        device.save(update_fields=("polling_token_hash", "is_active"))
        AuditEvent.objects.create(
            event_type="device_credential_rotated",
            device_id=device.id,
            actor=request.user,
        )
        return Response({"id": device.id, "token": token})

    @action(detail=True, methods=("post",), url_path="sessions/next")
    def next_session(self, request, pk=None):
        from apps.biometrics.services import claim_next_session
        from apps.devices.authentication import authenticate_device

        if authenticate_device(request, pk) is None:
            return Response({"error": "Credencial do dispositivo inválida."}, status=401)
        device = Device.objects.get(pk=pk)
        device.last_seen_at = timezone.now()
        device.save(update_fields=("last_seen_at",))
        session = claim_next_session(device)
        if session is None:
            return Response({"session": None})
        return Response({
            "session": str(session.id),
            "operation_id": str(session.id),
            "status": session.status,
        })

    @action(
        detail=True,
        methods=("post",),
        url_path=r"sessions/(?P<session_id>[0-9a-f-]+)/complete",
    )
    def complete_session(self, request, pk=None, session_id=None):
        from datetime import datetime

        from django.db import IntegrityError
        from django.utils import timezone

        from apps.biometrics.models import BiometricSession
        from apps.biometrics.services import complete_session
        from apps.devices.authentication import authenticate_device

        device = authenticate_device(request, pk)
        if device is None:
            return Response({"error": "Credencial do dispositivo inválida."}, status=401)
        try:
            session = BiometricSession.objects.get(pk=session_id)
        except BiometricSession.DoesNotExist:
            return Response({"error": "Sessão não encontrada."}, status=404)
        fingerprint_id = request.data.get("fingerprint_id")
        captured_at_raw = request.data.get("captured_at")
        if set(request.data) != {"fingerprint_id", "captured_at"}:
            return Response({"error": "Envie apenas fingerprint_id e captured_at."}, status=400)
        if isinstance(fingerprint_id, bool) or not isinstance(fingerprint_id, int) or fingerprint_id < 1:
            return Response({"error": "fingerprint_id deve ser um inteiro positivo."}, status=400)
        if not isinstance(captured_at_raw, str):
            return Response({"error": "captured_at deve ser ISO 8601 com fuso."}, status=400)
        try:
            captured_at = datetime.fromisoformat(captured_at_raw.replace("Z", "+00:00"))
        except ValueError:
            return Response({"error": "captured_at deve ser ISO 8601 com fuso."}, status=400)
        if timezone.is_naive(captured_at):
            return Response({"error": "captured_at deve incluir o fuso horário."}, status=400)
        try:
            enrollment, created = complete_session(session, device, fingerprint_id, captured_at)
        except (ValueError, IntegrityError) as exc:
            return Response({"error": str(exc)}, status=409)
        device.last_seen_at = timezone.now()
        device.save(update_fields=("last_seen_at",))
        return Response({
            "session": str(session.id),
            "status": "completed",
            "device_id": enrollment.device_id,
            "fingerprint_id": enrollment.fingerprint_id,
        }, status=201 if created else 200)

    @action(
        detail=True,
        methods=("post",),
        url_path=r"sessions/(?P<session_id>[0-9a-f-]+)/fail",
    )
    def fail_session(self, request, pk=None, session_id=None):
        from django.db import transaction
        from django.utils import timezone

        from apps.biometrics.models import BiometricSession
        from apps.biometrics.services import record_event
        from apps.devices.authentication import authenticate_device

        device = authenticate_device(request, pk)
        if device is None:
            return Response({"error": "Credencial do dispositivo inválida."}, status=401)
        try:
            session = BiometricSession.objects.get(pk=session_id)
        except BiometricSession.DoesNotExist:
            return Response({"error": "Sessão não encontrada."}, status=404)
        codes = {"capture_timeout", "capture_failed", "finger_mismatch", "sensor_error", "storage_error"}
        failure_code = request.data.get("failure_code")
        if failure_code not in codes:
            return Response({"error": "failure_code não suportado."}, status=400)
        if session.device_id != device.id or session.status != BiometricSession.Status.IN_PROGRESS:
            return Response({"error": "A sessão não está activa neste dispositivo."}, status=409)
        with transaction.atomic():
            session.status = BiometricSession.Status.FAILED
            session.failure_code = failure_code
            session.save(update_fields=("status", "failure_code", "updated_at"))
            record_event("biometric_session_failed", session=session, device_id=device.id,
                         details={"failure_code": failure_code})
            device.last_seen_at = timezone.now()
            device.save(update_fields=("last_seen_at",))
        return Response({"session": str(session.id), "status": session.status})
