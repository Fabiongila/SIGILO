from rest_framework import serializers

from apps.voters.models import Voter


class VoterSerializer(serializers.ModelSerializer):
    registration_number = serializers.CharField(max_length=64, validators=[])
    biometric_session_id = serializers.SerializerMethodField()

    class Meta:
        model = Voter
        fields = (
            "id",
            "registration_number",
            "full_name",
            "date_of_birth",
            "sex",
            "province",
            "municipality",
            "is_active",
            "biometric_session_id",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "created_at", "updated_at")

    def validate_registration_number(self, value):
        value = value.strip().upper()
        queryset = Voter.objects.filter(registration_number__iexact=value)
        if self.instance:
            queryset = queryset.exclude(pk=self.instance.pk)
        if queryset.exists():
            raise serializers.ValidationError("Já existe um eleitor com este número de registo.")
        return value

    def validate_full_name(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("O nome completo é obrigatório.")
        return value

    def get_biometric_session_id(self, voter):
        session = voter.biometric_sessions.order_by("-created_at").first()
        return str(session.id) if session else None
