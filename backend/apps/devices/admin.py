from django.contrib import admin

from apps.devices.models import Device


@admin.register(Device)
class DeviceAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "status", "is_active", "last_seen_at")
    list_filter = ("is_active",)
    search_fields = ("id", "name")
    readonly_fields = ("polling_token_hash", "last_seen_at", "created_at")
