from django.utils import timezone
from rest_framework import serializers

from apps.elections.models import Election


class ElectionSerializer(serializers.ModelSerializer):
    created_by = serializers.PrimaryKeyRelatedField(read_only=True)

    class Meta:
        model = Election
        fields = (
            "id",
            "title",
            "description",
            "starts_at",
            "ends_at",
            "status",
            "rules",
            "created_by",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "created_by", "created_at", "updated_at")

    def validate(self, attrs):
        instance = self.instance
        starts_at = attrs.get("starts_at", getattr(instance, "starts_at", None))
        ends_at = attrs.get("ends_at", getattr(instance, "ends_at", None))
        if starts_at and ends_at and ends_at <= starts_at:
            raise serializers.ValidationError(
                {"ends_at": "A data de encerramento deve ser posterior ao início."}
            )

        rules = attrs.get("rules", getattr(instance, "rules", {}))
        if not isinstance(rules, dict):
            raise serializers.ValidationError({"rules": "As regras devem ser um objecto JSON."})

        if instance is None:
            if attrs.get("status", Election.Status.DRAFT) != Election.Status.DRAFT:
                raise serializers.ValidationError(
                    {"status": "Uma eleição deve ser criada em rascunho."}
                )
            return attrs
        if instance.status != Election.Status.DRAFT:
            mutable_fields = set(attrs) - {"status"}
            if mutable_fields:
                raise serializers.ValidationError(
                    "Só é possível editar os dados de uma eleição em rascunho."
                )

        new_status = attrs.get("status", instance.status)
        allowed_transitions = {
            Election.Status.DRAFT: {Election.Status.PUBLISHED, Election.Status.CANCELLED},
            Election.Status.PUBLISHED: {Election.Status.DRAFT, Election.Status.ACTIVE, Election.Status.CANCELLED},
            Election.Status.ACTIVE: {Election.Status.CLOSED},
            Election.Status.CLOSED: set(),
            Election.Status.CANCELLED: set(),
        }
        if new_status != instance.status and new_status not in allowed_transitions[instance.status]:
            raise serializers.ValidationError({"status": "Transição de estado não permitida."})

        if new_status == Election.Status.PUBLISHED and instance.candidates.count() == 0:
            raise serializers.ValidationError(
                {"status": "Adicione pelo menos uma opção antes de publicar a eleição."}
            )
        if new_status == Election.Status.ACTIVE:
            now = timezone.now()
            if not starts_at <= now <= ends_at:
                raise serializers.ValidationError(
                    {"status": "A eleição só pode ser activada dentro do período definido."}
                )
        if new_status == Election.Status.CLOSED and timezone.now() < ends_at:
            raise serializers.ValidationError(
                {"status": "A eleição só pode ser encerrada após a data final."}
            )
        return attrs
