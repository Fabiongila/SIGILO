import hashlib
import secrets

from rest_framework import serializers

from apps.devices.models import Device


class DeviceSerializer(serializers.ModelSerializer):
    token = serializers.CharField(read_only=True)
    status = serializers.CharField(read_only=True)

    class Meta:
        model = Device
        fields = ("id", "name", "is_active", "status", "last_seen_at", "created_at", "token")
        read_only_fields = ("last_seen_at", "created_at", "is_active")

    def create(self, validated_data):
        token = secrets.token_urlsafe(32)
        device = Device.objects.create(
            polling_token_hash=hashlib.sha256(token.encode("utf-8")).hexdigest(),
            **validated_data,
        )
        device.token = token
        return device
