from django.contrib import admin

from apps.audit.models import AuditEvent


@admin.register(AuditEvent)
class AuditEventAdmin(admin.ModelAdmin):
    list_display = ("event_type", "session", "device_id", "actor", "created_at")
    list_filter = ("event_type", "device_id")
    readonly_fields = (
        "event_type",
        "session",
        "device_id",
        "actor",
        "details",
        "created_at",
    )

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False
