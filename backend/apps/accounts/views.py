from drf_spectacular.utils import extend_schema
from rest_framework import generics, status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from apps.audit_logs.models import log_activity

from .models import User
from .permissions import IsAdminOrSuperAdmin, IsSuperAdmin
from .serializers import (
    AdminUserManageSerializer,
    ChangePasswordSerializer,
    CreateAdminSerializer,
    CustomTokenObtainPairSerializer,
    LogoutSerializer,
    ProfileUpdateSerializer,
    RegisterSerializer,
    UserSerializer,
)


class RegisterView(APIView):
    """Public customer registration endpoint returning JWT tokens."""

    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    @extend_schema(
        summary="Register a new customer account",
        request=RegisterSerializer,
        responses={201: UserSerializer},
        tags=["Authentication"],
    )
    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()

        requires_approval = user.role == User.Role.PROVIDER and not user.is_verified

        try:
            log_activity(
                actor=user,
                action="user_registered",
                target_type="User",
                target_id=user.id,
                description=f"New {user.get_role_display()} registered: {user.email}",
            )
        except Exception:
            pass

        try:
            from apps.notifications.models import Notification, notify_admins

            if requires_approval:
                notify_admins(
                    category=Notification.Category.PROVIDER,
                    title=f"Provider Approval Required: {user.full_name}",
                    message=f"{user.email} registered as a Rental Provider and is waiting for admin approval.",
                )
            else:
                notify_admins(
                    category=Notification.Category.SYSTEM,
                    title=f"New Customer Registered: {user.full_name}",
                    message=f"{user.email} registered a new Customer account.",
                )
        except Exception:
            pass

        if requires_approval:
            return Response(
                {
                    "message": (
                        "Your provider account is already registered. "
                        "Please wait for administrator approval before signing in."
                    ),
                    "requires_approval": True,
                    "user": UserSerializer(user).data,
                },
                status=status.HTTP_201_CREATED,
            )

        refresh = RefreshToken.for_user(user)
        refresh["role"] = user.role
        refresh["email"] = user.email

        return Response(
            {
                "message": "Account registered successfully. Please sign in to continue.",
                "requires_approval": False,
                "user": UserSerializer(user).data,
                "access": str(refresh.access_token),
                "refresh": str(refresh),
            },
            status=status.HTTP_201_CREATED,
        )


class LoginView(TokenObtainPairView):
    """Authenticate with email and password to obtain JWT access & refresh tokens."""

    serializer_class = CustomTokenObtainPairSerializer
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    @extend_schema(summary="Log in with email and password", tags=["Authentication"])
    def post(self, request, *args, **kwargs):
        response = super().post(request, *args, **kwargs)
        if response.status_code == status.HTTP_200_OK:
            user_data = response.data.get("user", {})
            user_obj = User.objects.filter(id=user_data.get("id")).first()
            log_activity(
                actor=user_obj,
                action="user_login",
                target_type="User",
                target_id=user_data.get("id", ""),
                description=f"{user_data.get('email', 'User')} logged in.",
            )
        return response


class RefreshTokenView(TokenRefreshView):
    """Obtain a new access token using a valid refresh token."""

    @extend_schema(summary="Refresh JWT access token", tags=["Authentication"])
    def post(self, request, *args, **kwargs):
        return super().post(request, *args, **kwargs)


class LogoutView(APIView):
    """Invalidate the current refresh token by adding it to the JWT blacklist."""

    permission_classes = [IsAuthenticated]

    @extend_schema(
        summary="Log out and blacklist refresh token",
        request=LogoutSerializer,
        responses={200: dict},
        tags=["Authentication"],
    )
    def post(self, request):
        serializer = LogoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(
            {"message": "Logged out successfully."},
            status=status.HTTP_200_OK,
        )


class MeView(APIView):
    """Retrieve or update the currently authenticated user's profile."""

    permission_classes = [IsAuthenticated]

    @extend_schema(
        summary="Get current user profile",
        responses={200: UserSerializer},
        tags=["Authentication"],
    )
    def get(self, request):
        return Response(UserSerializer(request.user).data, status=status.HTTP_200_OK)

    @extend_schema(
        summary="Update current user profile",
        request=ProfileUpdateSerializer,
        responses={200: UserSerializer},
        tags=["Authentication"],
    )
    def patch(self, request):
        serializer = ProfileUpdateSerializer(
            instance=request.user,
            data=request.data,
            partial=True,
        )
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(UserSerializer(user).data, status=status.HTTP_200_OK)


class ChangePasswordView(APIView):
    """Change password for the currently authenticated user."""

    permission_classes = [IsAuthenticated]

    @extend_schema(
        summary="Change current user password",
        request=ChangePasswordSerializer,
        responses={200: dict},
        tags=["Authentication"],
    )
    def post(self, request):
        serializer = ChangePasswordSerializer(
            data=request.data,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(
            {"message": "Password changed successfully."},
            status=status.HTTP_200_OK,
        )


class UserManagementViewSet(viewsets.ModelViewSet):
    """
    Admin and Super Admin user management endpoints.
    Supports listing, filtering, inspecting, and updating user status/roles.
    """

    queryset = User.objects.select_related("customer_profile").all()
    serializer_class = AdminUserManageSerializer
    permission_classes = [IsAdminOrSuperAdmin]
    http_method_names = ["get", "patch", "post", "head", "options"]
    filterset_fields = ["role", "is_active", "is_verified", "preferred_language"]
    search_fields = ["email", "first_name", "last_name", "phone_number"]
    ordering_fields = ["date_joined", "email", "role"]

    def create(self, request, *args, **kwargs):
        return Response(
            {
                "detail": (
                    "Use /api/v1/auth/register/ for customer registration or "
                    "/api/v1/users/create-admin/ (Super Admin only) for admin accounts."
                )
            },
            status=status.HTTP_405_METHOD_NOT_ALLOWED,
        )

    def partial_update(self, request, *args, **kwargs):
        response = super().partial_update(request, *args, **kwargs)
        updated_user = self.get_object()
        try:
            log_activity(
                actor=request.user,
                action="user_updated_by_admin",
                target_type="User",
                target_id=updated_user.id,
                description=f"Admin {request.user.email} updated {updated_user.email} (active={updated_user.is_active}, verified={updated_user.is_verified}).",
            )
        except Exception:
            pass

        if updated_user.role == User.Role.PROVIDER and updated_user.is_verified:
            try:
                from django.utils import timezone
                from apps.locations.models import District
                from apps.notifications.models import Notification, notify_admins
                from apps.providers.models import ProviderProfile

                if not hasattr(updated_user, "provider_profile"):
                    district = District.objects.select_related("region__island").first()
                    if district:
                        ProviderProfile.objects.create(
                            user=updated_user,
                            provider_type=ProviderProfile.ProviderType.INDIVIDUAL,
                            display_name=updated_user.full_name or updated_user.email,
                            contact_phone=updated_user.phone_number or "+255000000000",
                            contact_email=updated_user.email,
                            island=district.region.island,
                            region=district.region,
                            district=district,
                            verification_status=ProviderProfile.VerificationStatus.APPROVED,
                            verified_at=timezone.now(),
                            verified_by=request.user,
                        )
                else:
                    profile = updated_user.provider_profile
                    if profile.verification_status != ProviderProfile.VerificationStatus.APPROVED:
                        profile.verification_status = ProviderProfile.VerificationStatus.APPROVED
                        profile.verified_at = timezone.now()
                        profile.verified_by = request.user
                        profile.save(
                            update_fields=["verification_status", "verified_at", "verified_by", "updated_at"]
                        )

                Notification.objects.create(
                    recipient=updated_user,
                    category=Notification.Category.PROVIDER,
                    title="Provider Account Approved",
                    message="Your RentZanzibar provider account has been approved. You can now add rental assets.",
                )
                notify_admins(
                    category=Notification.Category.PROVIDER,
                    title=f"Provider Approved: {updated_user.full_name}",
                    message=f"{updated_user.email} was approved by {request.user.email}.",
                )
            except Exception:
                pass
        return response
        if response.status_code == status.HTTP_200_OK:
            log_activity(
                actor=request.user,
                action="user_updated",
                target_type="User",
                target_id=response.data.get("id", ""),
                description=f"Updated user account {response.data.get('email', '')}.",
            )
        return response

    @extend_schema(
        summary="Create an Administrator account (Super Admin only)",
        request=CreateAdminSerializer,
        responses={201: UserSerializer},
        tags=["User Management"],
    )
    @action(
        detail=False,
        methods=["post"],
        url_path="create-admin",
        permission_classes=[IsSuperAdmin],
    )
    def create_admin(self, request):
        serializer = CreateAdminSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        admin_user = serializer.save()
        log_activity(
            actor=request.user,
            action="admin_created",
            target_type="User",
            target_id=admin_user.id,
            description=f"Created administrator account {admin_user.email}.",
        )
        return Response(
            UserSerializer(admin_user).data,
            status=status.HTTP_201_CREATED,
        )
