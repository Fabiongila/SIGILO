from datetime import timedelta

from django.conf import settings
from django.db import IntegrityError, transaction
from django.utils import timezone

from apps.audit.models import AuditEvent
from apps.biometrics.models import BiometricEnrollment, BiometricSession


def record_event(event_type, *, session=None, device_id="", actor=None, details=None):
    return AuditEvent.objects.create(
        event_type=event_type,
        session=session,
        device_id=device_id,
        actor=actor,
        details=details or {},
    )


def claim_next_session(device):
    with transaction.atomic():
        now = timezone.now()
        lease_before = now - timedelta(
            seconds=settings.DEVICE_CLAIM_LEASE_SECONDS
        )
        abandoned = BiometricSession.objects.select_for_update().filter(
            device_id=device.id,
            status=BiometricSession.Status.IN_PROGRESS,
            updated_at__lte=lease_before,
        )
        for stale in abandoned:
            if stale.expires_at and stale.expires_at <= now:
                stale.status = BiometricSession.Status.FAILED
                stale.failure_code = "session_expired"
            else:
                stale.status = BiometricSession.Status.QUEUED
            stale.claimed_at = None
            stale.save(update_fields=("status", "failure_code", "claimed_at", "updated_at"))
            record_event("biometric_session_recovered", session=stale, device_id=device.id)

        expired_sessions = BiometricSession.objects.select_for_update().filter(
            status__in=(BiometricSession.Status.PENDING, BiometricSession.Status.QUEUED),
            expires_at__lte=now,
        )
        for expired in expired_sessions:
            expired.status = BiometricSession.Status.FAILED
            expired.failure_code = "session_expired"
            expired.save(update_fields=("status", "failure_code", "updated_at"))
            record_event("biometric_session_expired", session=expired, device_id=expired.device_id)
        session = (
            BiometricSession.objects.select_for_update()
            .filter(device_id=device.id, status=BiometricSession.Status.IN_PROGRESS)
            .order_by("created_at")
            .first()
        )
        if session is None:
            session = (
                BiometricSession.objects.select_for_update()
                .filter(device_id=device.id, status=BiometricSession.Status.QUEUED)
                .order_by("created_at")
                .first()
            )
        if session is None:
            return None
        if session.expires_at and session.expires_at <= now:
            session.status = BiometricSession.Status.FAILED
            session.failure_code = "session_expired"
            session.save(update_fields=("status", "failure_code", "updated_at"))
            record_event("biometric_session_expired", session=session, device_id=device.id)
            return None
        if session.status == BiometricSession.Status.QUEUED:
            session.status = BiometricSession.Status.IN_PROGRESS
            session.claimed_at = now
            session.save(update_fields=("status", "claimed_at", "updated_at"))
            record_event(
                "biometric_session_started",
                session=session,
                device_id=device.id,
            )
        else:
            # Authenticated polling is also a lease heartbeat while capture is
            # active, preventing a healthy long capture from being reclaimed.
            session.save(update_fields=("updated_at",))
        return session


def complete_session(session, device, fingerprint_id, captured_at):
    with transaction.atomic():
        locked_session = BiometricSession.objects.select_for_update().get(pk=session.pk)
        now = timezone.now()
        if captured_at > now + timedelta(minutes=5):
            raise ValueError("A data de captura não pode estar no futuro.")
        existing = BiometricEnrollment.objects.filter(voter=locked_session.voter).first()
        if locked_session.status == BiometricSession.Status.COMPLETED:
            if (
                existing
                and existing.device_id == device.id
                and existing.fingerprint_id == fingerprint_id
                and existing.captured_at == captured_at
            ):
                return existing, False
            raise ValueError("A sessão já foi concluída com dados diferentes.")
        if locked_session.expires_at and locked_session.expires_at <= now:
            raise ValueError("A sessão biométrica expirou; solicite uma nova tentativa.")
        if locked_session.device_id != device.id:
            raise ValueError("A sessão não pertence a este dispositivo.")
        if locked_session.status != BiometricSession.Status.IN_PROGRESS:
            raise ValueError("A sessão não está em execução.")
        if existing:
            raise ValueError("O eleitor já tem uma referência biométrica associada.")

        try:
            enrollment = BiometricEnrollment.objects.create(
                voter=locked_session.voter,
                session=locked_session,
                device_id=device.id,
                fingerprint_id=fingerprint_id,
                captured_at=captured_at,
            )
        except IntegrityError as exc:
            raise ValueError("Esta posição biométrica já está associada.") from exc

        locked_session.status = BiometricSession.Status.COMPLETED
        locked_session.completed_at = timezone.now()
        locked_session.claimed_at = None
        locked_session.failure_code = ""
        locked_session.save(
            update_fields=("status", "completed_at", "claimed_at", "failure_code", "updated_at")
        )
        record_event(
            "biometric_session_completed",
            session=locked_session,
            device_id=device.id,
        )
        return enrollment, True
