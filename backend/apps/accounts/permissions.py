from rest_framework.permissions import BasePermission


class IsSuperAdmin(BasePermission):
    """Allows access only to Super Administrators."""

    message = "Only Super Administrators can perform this action."

    def has_permission(self, request, view):
        user = request.user
        return bool(user and user.is_authenticated and user.is_super_admin)


class IsAdminOrSuperAdmin(BasePermission):
    """Allows access to Administrators and Super Administrators."""

    message = "Administrator privileges are required for this action."

    def has_permission(self, request, view):
        user = request.user
        return bool(user and user.is_authenticated and user.is_platform_admin)


class IsProvider(BasePermission):
    """Allows access only to Rental Providers (Owners)."""

    message = "Only Rental Providers can perform this action."

    def has_permission(self, request, view):
        user = request.user
        return bool(user and user.is_authenticated and user.role == user.Role.PROVIDER)


class IsOwnerStaff(BasePermission):
    """Allows access only to Owner Staff accounts."""

    message = "Only Owner Staff accounts can perform this action."

    def has_permission(self, request, view):
        user = request.user
        return bool(user and user.is_authenticated and user.role == user.Role.STAFF)


class IsProviderOrStaff(BasePermission):
    """Allows access to Rental Providers and their Staff members."""

    message = "Provider or Staff access is required."

    def has_permission(self, request, view):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and user.role in (user.Role.PROVIDER, user.Role.STAFF)
        )


class IsCustomer(BasePermission):
    """Allows access only to Customer accounts."""

    message = "Only Customer accounts can perform this action."

    def has_permission(self, request, view):
        user = request.user
        return bool(user and user.is_authenticated and user.role == user.Role.CUSTOMER)
