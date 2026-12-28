from rest_framework import serializers, viewsets

from apps.accounts.permissions import RolePermission
from apps.candidates.models import Candidate
from apps.candidates.serializers import CandidateSerializer


class CandidateViewSet(viewsets.ModelViewSet):
    queryset = Candidate.objects.select_related("election")
    serializer_class = CandidateSerializer
    permission_classes = [RolePermission]
    search_fields = ("name", "description")
    ordering_fields = ("display_order", "name", "created_at")

    def get_queryset(self):
        queryset = super().get_queryset()
        election_id = self.request.query_params.get("election")
        if election_id:
            queryset = queryset.filter(election_id=election_id)
        return queryset

    def perform_destroy(self, instance):
        if instance.election.status != "draft":
            raise serializers.ValidationError(
                "Só é possível eliminar opções de uma eleição em rascunho."
            )
        instance.delete()
