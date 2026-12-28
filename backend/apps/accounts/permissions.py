from rest_framework.permissions import BasePermission, SAFE_METHODS


ADMINISTRATOR = "Administrator"
ELECTION_MANAGER = "ElectionManager"
AUDITOR = "Auditor"

READ_ROLES = {ADMINISTRATOR, ELECTION_MANAGER, AUDITOR}
WRITE_ROLES = {ADMINISTRATOR, ELECTION_MANAGER}


class RolePermission(BasePermission):
    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        if user.is_superuser:
            return True

        roles = set(user.groups.values_list("name", flat=True))
        allowed_roles = READ_ROLES if request.method in SAFE_METHODS else WRITE_ROLES
        return bool(roles & allowed_roles)
