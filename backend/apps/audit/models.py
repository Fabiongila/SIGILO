from django.conf import settings
from django.db import models

from apps.biometrics.models import BiometricSession


class AuditEvent(models.Model):
    event_type = models.CharField(max_length=64)
    session = models.ForeignKey(
        BiometricSession,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="audit_events",
    )
    device_id = models.CharField(max_length=64, blank=True)
    actor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="audit_events",
    )
    details = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-created_at",)

    def __str__(self):
        return f"{self.event_type}:{self.created_at.isoformat()}"
