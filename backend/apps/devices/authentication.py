import hashlib
import secrets

from django.conf import settings

from apps.devices.models import Device


def authenticate_device(request, device_id):
    if not settings.DEBUG and not request.is_secure():
        return None
    token = request.headers.get("X-Device-Token", "")
    if not token:
        return None
    try:
        device = Device.objects.get(pk=device_id, is_active=True)
    except Device.DoesNotExist:
        return None
    token_hash = hashlib.sha256(token.encode("utf-8")).hexdigest()
    if not secrets.compare_digest(device.polling_token_hash, token_hash):
        return None
    return device
