from drf_spectacular.utils import extend_schema
from rest_framework import generics, status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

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

        refresh = RefreshToken.for_user(user)
        refresh["role"] = user.role
        refresh["email"] = user.email

        return Response(
            {
                "message": "Account registered successfully.",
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
        return super().post(request, *args, **kwargs)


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
        return Response(
            UserSerializer(admin_user).data,
            status=status.HTTP_201_CREATED,
        )
