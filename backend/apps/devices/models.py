import uuid

from django.db import models


class Device(models.Model):
    id = models.CharField(max_length=64, primary_key=True)
    name = models.CharField(max_length=120)
    polling_token_hash = models.CharField(max_length=64)
    is_active = models.BooleanField(default=True)
    last_seen_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    @property
    def status(self):
        from datetime import timedelta

        from django.conf import settings
        from django.utils import timezone

        if not self.is_active:
            return "revoked"
        timeout = getattr(settings, "DEVICE_ONLINE_TIMEOUT_SECONDS", 90)
        if self.last_seen_at and self.last_seen_at >= timezone.now() - timedelta(seconds=timeout):
            return "online"
        return "offline"

    def __str__(self):
        return self.name

    @staticmethod
    def new_token():
        return uuid.uuid4().hex + uuid.uuid4().hex
