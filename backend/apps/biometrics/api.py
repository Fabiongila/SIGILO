from datetime import datetime, timedelta

from django.conf import settings
from django.db import IntegrityError, transaction
from django.utils import timezone
from rest_framework import serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.accounts.permissions import RolePermission
from apps.audit.models import AuditEvent
from apps.biometrics.models import BiometricSession
from apps.biometrics.serializers import BiometricSessionSerializer
from apps.biometrics.services import complete_session, record_event
from apps.devices.authentication import authenticate_device
from apps.devices.models import Device
from apps.voters.models import Voter


class BiometricSessionViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = BiometricSession.objects.select_related("voter").order_by("-created_at")
    serializer_class = BiometricSessionSerializer
    permission_classes = [RolePermission]
    filter_backends = []

    def get_queryset(self):
        queryset = super().get_queryset()
        voter_id = self.request.query_params.get("voter")
        if voter_id:
            queryset = queryset.filter(voter_id=voter_id)
        return queryset

    @action(detail=True, methods=("post",))
    def start(self, request, pk=None):
        session = self.get_object()
        device_id = request.data.get("device_id")
        if not isinstance(device_id, str):
            return Response({"error": "device_id é obrigatório."}, status=400)
        try:
            device = Device.objects.get(pk=device_id, is_active=True)
        except Device.DoesNotExist:
            return Response({"error": "Dispositivo não encontrado ou inactivo."}, status=404)
        with transaction.atomic():
            session = BiometricSession.objects.select_for_update().get(pk=session.pk)
            if session.status != BiometricSession.Status.PENDING:
                return Response({"error": "A sessão não está pendente."}, status=409)
            if session.expires_at and session.expires_at <= timezone.now():
                session.status = BiometricSession.Status.FAILED
                session.failure_code = "session_expired"
                session.save(update_fields=("status", "failure_code", "updated_at"))
                return Response({"error": "A sessão biométrica expirou."}, status=410)
            session.device_id = device.id
            session.status = BiometricSession.Status.QUEUED
            session.save(update_fields=("device_id", "status", "updated_at"))
            record_event(
                "biometric_session_queued",
                session=session,
                device_id=device.id,
                actor=request.user,
            )
        return Response(BiometricSessionSerializer(session).data)

    @action(detail=True, methods=("post",))
    def retry(self, request, pk=None):
        session = self.get_object()
        if session.status != BiometricSession.Status.FAILED:
            return Response({"error": "Só é possível repetir uma sessão falhada."}, status=409)
        if hasattr(session, "enrollment"):
            return Response({"error": "A sessão já tem uma inscrição biométrica."}, status=409)
        session.status = BiometricSession.Status.PENDING
        session.device_id = ""
        session.failure_code = ""
        session.completed_at = None
        session.claimed_at = None
        session.expires_at = timezone.now() + timedelta(
            seconds=settings.BIOMETRIC_SESSION_TTL_SECONDS
        )
        session.save(
            update_fields=(
                "status",
                "device_id",
                "failure_code",
                "completed_at",
                "claimed_at",
                "expires_at",
                "updated_at",
            )
        )
        record_event("biometric_session_retried", session=session, actor=request.user)
        return Response(BiometricSessionSerializer(session).data)

    @action(detail=True, methods=("post",))
    def complete(self, request, pk=None):
        session = self.get_object()
        device_id = request.headers.get("X-Device-ID", "")
        device = authenticate_device(request, device_id)
        if device is None:
            return Response({"error": "Credencial do dispositivo inválida."}, status=401)
        sensor = request.data.get("sensor")
        if not isinstance(sensor, dict) or set(sensor) != {
            "device_id",
            "fingerprint_id",
            "captured_at",
        }:
            return Response(
                {"error": "Envie sensor.device_id, sensor.fingerprint_id e sensor.captured_at."},
                status=400,
            )
        if sensor["device_id"] != device.id:
            return Response({"error": "O device_id não corresponde à credencial."}, status=400)
        fingerprint_id = sensor["fingerprint_id"]
        if isinstance(fingerprint_id, bool) or not isinstance(fingerprint_id, int) or fingerprint_id < 1:
            return Response({"error": "sensor.fingerprint_id deve ser um inteiro positivo."}, status=400)
        captured_at_raw = sensor["captured_at"]
        if not isinstance(captured_at_raw, str):
            return Response({"error": "sensor.captured_at deve ser ISO 8601 com fuso."}, status=400)
        try:
            captured_at = datetime.fromisoformat(captured_at_raw.replace("Z", "+00:00"))
        except ValueError:
            return Response({"error": "sensor.captured_at deve ser ISO 8601 com fuso."}, status=400)
        if timezone.is_naive(captured_at):
            return Response({"error": "sensor.captured_at deve incluir o fuso horário."}, status=400)

        try:
            enrollment, created = complete_session(
                session,
                device,
                fingerprint_id,
                captured_at,
            )
        except (ValueError, IntegrityError) as exc:
            return Response({"error": str(exc)}, status=409)
        device.last_seen_at = timezone.now()
        device.save(update_fields=("last_seen_at",))
        return Response(
            {
                "session_id": str(session.id),
                "operation_id": str(session.id),
                "status": BiometricSession.Status.COMPLETED,
                "device_id": enrollment.device_id,
                "fingerprint_id": enrollment.fingerprint_id,
            },
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )

    @action(detail=True, methods=("post",))
    def fail(self, request, pk=None):
        session = self.get_object()
        device_id = request.headers.get("X-Device-ID", "")
        device = authenticate_device(request, device_id)
        if device is None:
            return Response({"error": "Credencial do dispositivo inválida."}, status=401)
        if session.device_id != device.id or session.status != BiometricSession.Status.IN_PROGRESS:
            return Response({"error": "A sessão não está activa neste dispositivo."}, status=409)
        failure_code = request.data.get("failure_code")
        allowed_codes = {"capture_timeout", "capture_failed", "finger_mismatch", "sensor_error", "storage_error"}
        if failure_code not in allowed_codes:
            return Response({"error": "failure_code não suportado."}, status=400)
        with transaction.atomic():
            session.status = BiometricSession.Status.FAILED
            session.failure_code = failure_code
            session.save(update_fields=("status", "failure_code", "updated_at"))
            record_event(
                "biometric_session_failed",
                session=session,
                device_id=device.id,
                details={"failure_code": failure_code},
            )
            device.last_seen_at = timezone.now()
            device.save(update_fields=("last_seen_at",))
        return Response(BiometricSessionSerializer(session).data)


class VoterBiometricSessionViewSet(viewsets.ViewSet):
    permission_classes = [RolePermission]

    def create(self, request, voter_pk=None):
        try:
            voter = Voter.objects.get(pk=voter_pk, is_active=True)
        except Voter.DoesNotExist:
            return Response({"error": "Cidadão não encontrado ou inactivo."}, status=404)
        if hasattr(voter, "biometric_enrollment"):
            return Response({"error": "O cidadão já tem biometria associada."}, status=409)
        try:
            with transaction.atomic():
                session = BiometricSession.objects.create(
                    voter=voter,
                    created_by=request.user,
                    expires_at=timezone.now() + timedelta(
                        seconds=settings.BIOMETRIC_SESSION_TTL_SECONDS
                    ),
                )
                record_event(
                    "biometric_session_created",
                    session=session,
                    actor=request.user,
                )
        except IntegrityError:
            return Response(
                {"error": "O cidadão já tem uma sessão biométrica activa."},
                status=409,
            )
        return Response(
            BiometricSessionSerializer(session).data,
            status=status.HTTP_201_CREATED,
        )
