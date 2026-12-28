from rest_framework import serializers

from apps.candidates.models import Candidate
from apps.elections.models import Election


class CandidateSerializer(serializers.ModelSerializer):
    election = serializers.PrimaryKeyRelatedField(queryset=Election.objects.all())

    class Meta:
        model = Candidate
        fields = (
            "id",
            "election",
            "name",
            "description",
            "display_order",
            "is_active",
            "created_at",
        )
        read_only_fields = ("id", "created_at")

    def validate(self, attrs):
        election = attrs.get("election", self.instance.election if self.instance else None)
        if election and election.status != Election.Status.DRAFT:
            raise serializers.ValidationError(
                {"election": "Só é possível gerir opções de uma eleição em rascunho."}
            )
        return attrs

    def validate_name(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("O nome da opção é obrigatório.")
        return value
