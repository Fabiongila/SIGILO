from django.contrib import admin

from apps.voters.models import Voter


@admin.register(Voter)
class VoterAdmin(admin.ModelAdmin):
    list_display = ("registration_number", "full_name", "province", "municipality", "is_active")
    list_filter = ("is_active", "province")
    search_fields = ("registration_number", "full_name")
