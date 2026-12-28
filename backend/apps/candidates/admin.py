from django.contrib import admin

from apps.candidates.models import Candidate


@admin.register(Candidate)
class CandidateAdmin(admin.ModelAdmin):
    list_display = ("name", "election", "display_order", "is_active")
    list_filter = ("election", "is_active")
    search_fields = ("name", "election__title")
