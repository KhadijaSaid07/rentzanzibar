from django.contrib.auth.password_validation import validate_password
from django.db import transaction
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.tokens import RefreshToken

from .models import CustomerProfile, User


class CustomerProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = CustomerProfile
        fields = ["address", "profile_photo", "bio"]


class UserSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(read_only=True)
    role_display = serializers.CharField(source="get_role_display", read_only=True)
    customer_profile = CustomerProfileSerializer(read_only=True)

    class Meta:
        model = User
        fields = [
            "id",
            "email",
            "first_name",
            "last_name",
            "full_name",
            "phone_number",
            "role",
            "role_display",
            "preferred_language",
            "is_active",
            "is_verified",
            "date_joined",
            "customer_profile",
        ]
        read_only_fields = [
            "id",
            "email",
            "role",
            "is_active",
            "is_verified",
            "date_joined",
        ]


class RegisterSerializer(serializers.ModelSerializer):
    """
    Public registration serializer for Customer or Rental Provider accounts.
    Customers are active immediately; Rental Providers require Admin approval before sign-in.
    """

    account_type = serializers.ChoiceField(
        choices=[("customer", "Customer"), ("provider", "Rental Provider")],
        write_only=True,
        required=False,
        default="customer",
    )
    password = serializers.CharField(
        write_only=True,
        required=True,
        validators=[validate_password],
        style={"input_type": "password"},
    )
    confirm_password = serializers.CharField(
        write_only=True,
        required=True,
        style={"input_type": "password"},
    )

    class Meta:
        model = User
        fields = [
            "email",
            "first_name",
            "last_name",
            "phone_number",
            "preferred_language",
            "account_type",
            "password",
            "confirm_password",
        ]

    def validate_email(self, value):
        normalized = value.strip().lower()
        if User.objects.filter(email=normalized).exists():
            raise serializers.ValidationError("A user with this email already exists.")
        return normalized

    def validate(self, attrs):
        if attrs["password"] != attrs["confirm_password"]:
            raise serializers.ValidationError(
                {"confirm_password": "Passwords do not match."}
            )
        return attrs

    @transaction.atomic
    def create(self, validated_data):
        validated_data.pop("confirm_password")
        account_type = validated_data.pop("account_type", "customer")
        password = validated_data.pop("password")
        is_provider = account_type == "provider"
        user = User.objects.create_user(
            password=password,
            role=User.Role.PROVIDER if is_provider else User.Role.CUSTOMER,
            is_verified=not is_provider,
            **validated_data,
        )
        CustomerProfile.objects.create(user=user)
        return user


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    """Adds basic user identity and role info alongside JWT tokens on login."""

    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token["role"] = user.role
        token["email"] = user.email
        return token

    def validate(self, attrs):
        if "email" in attrs and isinstance(attrs["email"], str):
            attrs["email"] = attrs["email"].strip().lower()
        data = super().validate(attrs)
        if self.user.role == User.Role.PROVIDER and not self.user.is_verified:
            raise serializers.ValidationError(
                {
                    "detail": (
                        "Your provider account is already registered. "
                        "Please wait for administrator approval before signing in."
                    )
                }
            )
        data["user"] = UserSerializer(self.user).data
        return data


class LogoutSerializer(serializers.Serializer):
    refresh = serializers.CharField(required=True)

    def save(self, **kwargs):
        try:
            token = RefreshToken(self.validated_data["refresh"])
            token.blacklist()
        except Exception:
            raise serializers.ValidationError(
                {"refresh": "Invalid or already expired refresh token."}
            )


class ProfileUpdateSerializer(serializers.ModelSerializer):
    address = serializers.CharField(max_length=255, required=False, allow_blank=True)
    bio = serializers.CharField(required=False, allow_blank=True)

    class Meta:
        model = User
        fields = [
            "first_name",
            "last_name",
            "phone_number",
            "preferred_language",
            "address",
            "bio",
        ]

    def update(self, instance, validated_data):
        address = validated_data.pop("address", None)
        bio = validated_data.pop("bio", None)

        for field, value in validated_data.items():
            setattr(instance, field, value)
        instance.save()

        if address is not None or bio is not None:
            profile, _ = CustomerProfile.objects.get_or_create(user=instance)
            if address is not None:
                profile.address = address
            if bio is not None:
                profile.bio = bio
            profile.save()

        return instance


class ChangePasswordSerializer(serializers.Serializer):
    current_password = serializers.CharField(write_only=True, required=True)
    new_password = serializers.CharField(
        write_only=True,
        required=True,
        validators=[validate_password],
    )
    confirm_new_password = serializers.CharField(write_only=True, required=True)

    def validate_current_password(self, value):
        user = self.context["request"].user
        if not user.check_password(value):
            raise serializers.ValidationError("Current password is incorrect.")
        return value

    def validate(self, attrs):
        if attrs["new_password"] != attrs["confirm_new_password"]:
            raise serializers.ValidationError(
                {"confirm_new_password": "New passwords do not match."}
            )
        return attrs

    def save(self, **kwargs):
        user = self.context["request"].user
        user.set_password(self.validated_data["new_password"])
        user.save(update_fields=["password", "updated_at"])
        return user


class AdminUserManageSerializer(serializers.ModelSerializer):
    """Used by Administrators and Super Administrators to manage user accounts."""

    class Meta:
        model = User
        fields = [
            "id",
            "email",
            "first_name",
            "last_name",
            "phone_number",
            "role",
            "preferred_language",
            "is_active",
            "is_verified",
            "date_joined",
        ]
        read_only_fields = ["id", "email", "date_joined"]

    def validate_role(self, value):
        request_user = self.context["request"].user
        # Only Super Admins can assign or modify admin/super_admin roles
        if value in (User.Role.ADMIN, User.Role.SUPER_ADMIN) and not request_user.is_super_admin:
            raise serializers.ValidationError(
                "Only a Super Administrator can assign Administrator roles."
            )
        return value


class CreateAdminSerializer(serializers.ModelSerializer):
    """Allows a Super Administrator to create an Administrator account."""

    password = serializers.CharField(
        write_only=True,
        required=True,
        validators=[validate_password],
    )

    class Meta:
        model = User
        fields = [
            "email",
            "first_name",
            "last_name",
            "phone_number",
            "preferred_language",
            "password",
        ]

    def validate_email(self, value):
        normalized = value.strip().lower()
        if User.objects.filter(email=normalized).exists():
            raise serializers.ValidationError("A user with this email already exists.")
        return normalized

    def create(self, validated_data):
        password = validated_data.pop("password")
        return User.objects.create_user(
            password=password,
            role=User.Role.ADMIN,
            is_staff=True,
            is_verified=True,
            **validated_data,
        )
