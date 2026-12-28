from django.contrib import admin

from apps.elections.models import Election


@admin.register(Election)
class ElectionAdmin(admin.ModelAdmin):
    list_display = ("title", "status", "starts_at", "ends_at", "created_by")
    list_filter = ("status",)
    search_fields = ("title",)
