from django.contrib import admin

from apps.biometrics.models import BiometricEnrollment, BiometricSession


@admin.register(BiometricSession)
class BiometricSessionAdmin(admin.ModelAdmin):
    list_display = ("id", "voter", "device_id", "status", "created_at", "completed_at")
    list_filter = ("status", "device_id")
    search_fields = ("voter__registration_number", "voter__full_name", "device_id")
    readonly_fields = ("id", "created_at", "updated_at", "completed_at")


@admin.register(BiometricEnrollment)
class BiometricEnrollmentAdmin(admin.ModelAdmin):
    list_display = ("voter", "device_id", "fingerprint_id", "captured_at")
    list_filter = ("device_id",)
    search_fields = ("voter__registration_number", "voter__full_name", "device_id")
    readonly_fields = ("voter", "session", "device_id", "fingerprint_id", "captured_at")
