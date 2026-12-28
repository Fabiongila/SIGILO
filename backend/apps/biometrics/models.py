import uuid

from django.conf import settings
from django.db import models

from apps.voters.models import Voter


class BiometricSession(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending", "Pendente"
        QUEUED = "queued", "Na fila do dispositivo"
        IN_PROGRESS = "in_progress", "Em curso"
        COMPLETED = "completed", "Concluída"
        FAILED = "failed", "Falhada"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    voter = models.ForeignKey(
        Voter,
        on_delete=models.PROTECT,
        related_name="biometric_sessions",
    )
    device_id = models.CharField(max_length=64, blank=True)
    status = models.CharField(
        max_length=16,
        choices=Status.choices,
        default=Status.PENDING,
    )
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="biometric_sessions",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    failure_code = models.CharField(max_length=64, blank=True)
    expires_at = models.DateTimeField(null=True, blank=True)
    claimed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ("created_at",)
        constraints = [
            models.UniqueConstraint(
                fields=("voter",),
                condition=models.Q(status__in=("pending", "queued", "in_progress")),
                name="one_active_biometric_session_per_voter",
            ),
        ]

    def __str__(self):
        return f"{self.voter_id}:{self.status}"


class BiometricEnrollment(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    voter = models.OneToOneField(
        Voter,
        on_delete=models.PROTECT,
        related_name="biometric_enrollment",
    )
    session = models.OneToOneField(
        BiometricSession,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="enrollment",
    )
    device_id = models.CharField(max_length=64)
    fingerprint_id = models.PositiveIntegerField()
    captured_at = models.DateTimeField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=("device_id", "fingerprint_id"),
                name="unique_device_fingerprint_slot",
            ),
        ]

    def __str__(self):
        return f"{self.device_id}:{self.fingerprint_id}"
