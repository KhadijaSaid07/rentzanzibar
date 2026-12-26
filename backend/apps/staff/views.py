from django.contrib.auth.password_validation import validate_password
from django.db import transaction
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import serializers, status, viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.accounts.models import User
from apps.audit_logs.models import log_activity
from apps.providers.models import ProviderProfile

from .models import BusinessStaff


class BusinessStaffSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(source="user.email", read_only=True)
    first_name = serializers.CharField(source="user.first_name", read_only=True)
    last_name = serializers.CharField(source="user.last_name", read_only=True)
    phone_number = serializers.CharField(source="user.phone_number", read_only=True)

    class Meta:
        model = BusinessStaff
        fields = [
            "id",
            "email",
            "first_name",
            "last_name",
            "phone_number",
            "job_title",
            "can_view_assets",
            "can_add_assets",
            "can_update_assets",
            "can_manage_bookings",
            "can_view_customers",
            "can_record_expenses",
            "can_view_payments",
            "can_manage_maintenance",
            "is_active",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]


class CreateBusinessStaffSerializer(serializers.Serializer):
    email = serializers.EmailField()
    first_name = serializers.CharField(max_length=100)
    last_name = serializers.CharField(max_length=100)
    phone_number = serializers.CharField(max_length=20, required=False, allow_blank=True, default="")
    password = serializers.CharField(write_only=True, validators=[validate_password])
    job_title = serializers.CharField(max_length=100, required=False, allow_blank=True, default="")
    can_view_assets = serializers.BooleanField(default=True)
    can_add_assets = serializers.BooleanField(default=False)
    can_update_assets = serializers.BooleanField(default=False)
    can_manage_bookings = serializers.BooleanField(default=False)
    can_view_customers = serializers.BooleanField(default=False)
    can_record_expenses = serializers.BooleanField(default=False)
    can_view_payments = serializers.BooleanField(default=False)
    can_manage_maintenance = serializers.BooleanField(default=False)

    def validate_email(self, value):
        normalized = value.strip().lower()
        if User.objects.filter(email=normalized).exists():
            raise serializers.ValidationError("A user with this email already exists.")
        return normalized

    @transaction.atomic
    def create(self, validated_data):
        provider = self.context["provider"]
        password = validated_data.pop("password")
        email = validated_data.pop("email")
        first_name = validated_data.pop("first_name")
        last_name = validated_data.pop("last_name")
        phone_number = validated_data.pop("phone_number", "")

        staff_user = User.objects.create_user(
            email=email,
            password=password,
            first_name=first_name,
            last_name=last_name,
            phone_number=phone_number,
            role=User.Role.STAFF,
            is_verified=True,
        )
        staff_member = BusinessStaff.objects.create(
            provider=provider,
            user=staff_user,
            **validated_data,
        )
        log_activity(
            actor=self.context["request"].user,
            action="staff_created",
            target_type="BusinessStaff",
            target_id=staff_member.id,
            description=f"Provider '{provider.display_name}' added staff member {email}.",
        )
        return staff_member


@extend_schema_view(
    list=extend_schema(summary="List my business staff (Provider Owner)", tags=["Staff Management"]),
    create=extend_schema(summary="Create a business staff account (Provider Owner)", tags=["Staff Management"]),
    partial_update=extend_schema(summary="Update staff permissions or status (Provider Owner)", tags=["Staff Management"]),
    destroy=extend_schema(summary="Deactivate a staff member (Provider Owner)", tags=["Staff Management"]),
)
class BusinessStaffViewSet(viewsets.ModelViewSet):
    """Only the owning approved Provider can manage their own business staff."""

    permission_classes = [IsAuthenticated]
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]

    def _get_owned_provider(self):
        return ProviderProfile.objects.filter(
            user=self.request.user,
            verification_status=ProviderProfile.VerificationStatus.APPROVED,
        ).first()

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return BusinessStaff.objects.none()
        provider = self._get_owned_provider()
        if not provider:
            return BusinessStaff.objects.none()
        return BusinessStaff.objects.filter(provider=provider).select_related("user")

    def get_serializer_class(self):
        if self.action == "create":
            return CreateBusinessStaffSerializer
        return BusinessStaffSerializer

    def create(self, request, *args, **kwargs):
        provider = self._get_owned_provider()
        if not provider:
            return Response(
                {"detail": "Only approved provider owners can create staff accounts."},
                status=status.HTTP_403_FORBIDDEN,
            )
        serializer = CreateBusinessStaffSerializer(
            data=request.data, context={"request": request, "provider": provider}
        )
        serializer.is_valid(raise_exception=True)
        staff_member = serializer.save()
        return Response(
            BusinessStaffSerializer(staff_member).data,
            status=status.HTTP_201_CREATED,
        )

    def partial_update(self, request, *args, **kwargs):
        instance = self.get_object()
        serializer = BusinessStaffSerializer(instance, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        updated = serializer.save()
        if "is_active" in request.data:
            updated.user.is_active = updated.is_active
            updated.user.save(update_fields=["is_active"])
        return Response(BusinessStaffSerializer(updated).data)

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        instance.is_active = False
        instance.save(update_fields=["is_active", "updated_at"])
        instance.user.is_active = False
        instance.user.save(update_fields=["is_active"])
        return Response(status=status.HTTP_204_NO_CONTENT)
