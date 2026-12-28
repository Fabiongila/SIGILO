from rest_framework import serializers

from apps.biometrics.models import BiometricSession


class BiometricSessionSerializer(serializers.ModelSerializer):
    voter_name = serializers.CharField(source="voter.full_name", read_only=True)
    registration_number = serializers.CharField(
        source="voter.registration_number",
        read_only=True,
    )

    class Meta:
        model = BiometricSession
        fields = (
            "id",
            "voter",
            "voter_name",
            "registration_number",
            "device_id",
            "status",
            "failure_code",
            "created_at",
            "updated_at",
            "completed_at",
            "expires_at",
        )
        read_only_fields = fields
