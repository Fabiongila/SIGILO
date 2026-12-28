from rest_framework import serializers, viewsets

from apps.accounts.permissions import RolePermission
from apps.elections.models import Election
from apps.elections.serializers import ElectionSerializer


class ElectionViewSet(viewsets.ModelViewSet):
    queryset = Election.objects.select_related("created_by").prefetch_related("candidates")
    serializer_class = ElectionSerializer
    permission_classes = [RolePermission]
    search_fields = ("title", "description")
    ordering_fields = ("title", "starts_at", "ends_at", "created_at")

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    def perform_destroy(self, instance):
        if instance.status != Election.Status.DRAFT:
            raise serializers.ValidationError(
                "Só é possível eliminar uma eleição em rascunho."
            )
        instance.delete()
