from django.db import transaction
from django.utils import timezone
from rest_framework import serializers

from apps.accounts.models import User

from .models import ProviderProfile, VerificationDocument, VerificationRequest


class PublicProviderSerializer(serializers.ModelSerializer):
    """
    Safe public provider representation for the marketplace.
    Never exposes private street addresses, registration IDs, or identity documents.
    """

    provider_type_display = serializers.CharField(
        source="get_provider_type_display", read_only=True
    )
    island_name = serializers.CharField(source="island.name", read_only=True)
    region_name = serializers.CharField(source="region.name", read_only=True)
    district_name = serializers.CharField(source="district.name", read_only=True)
    shehia_name = serializers.CharField(
        source="shehia.name", read_only=True, default=""
    )
    is_verified = serializers.BooleanField(source="is_approved", read_only=True)

    class Meta:
        model = ProviderProfile
        fields = [
            "id",
            "display_name",
            "provider_type",
            "provider_type_display",
            "description",
            "island",
            "island_name",
            "region",
            "region_name",
            "district",
            "district_name",
            "shehia",
            "shehia_name",
            "is_verified",
            "verified_at",
        ]


class VerificationDocumentSerializer(serializers.ModelSerializer):
    document_type_display = serializers.CharField(
        source="get_document_type_display", read_only=True
    )

    class Meta:
        model = VerificationDocument
        fields = [
            "id",
            "provider",
            "verification_request",
            "document_type",
            "document_type_display",
            "document_number",
            "file",
            "uploaded_at",
        ]
        read_only_fields = ["id", "provider", "verification_request", "uploaded_at"]


class VerificationRequestSerializer(serializers.ModelSerializer):
    provider_name = serializers.CharField(source="provider.display_name", read_only=True)
    provider_email = serializers.EmailField(source="provider.user.email", read_only=True)
    reviewed_by_email = serializers.EmailField(
        source="reviewed_by.email", read_only=True, default=None
    )
    documents = VerificationDocumentSerializer(many=True, read_only=True)

    class Meta:
        model = VerificationRequest
        fields = [
            "id",
            "provider",
            "provider_name",
            "provider_email",
            "status",
            "submission_notes",
            "reviewed_by",
            "reviewed_by_email",
            "reviewed_at",
            "decision_reason",
            "submitted_at",
            "documents",
        ]
        read_only_fields = [
            "id",
            "provider",
            "status",
            "reviewed_by",
            "reviewed_at",
            "decision_reason",
            "submitted_at",
        ]


class ProviderProfileDetailSerializer(serializers.ModelSerializer):
    """Full provider profile visible only to the provider themselves and admins."""

    user_email = serializers.EmailField(source="user.email", read_only=True)
    island_name = serializers.CharField(source="island.name", read_only=True)
    region_name = serializers.CharField(source="region.name", read_only=True)
    district_name = serializers.CharField(source="district.name", read_only=True)
    shehia_name = serializers.CharField(
        source="shehia.name", read_only=True, default=""
    )
    verification_requests = VerificationRequestSerializer(many=True, read_only=True)
    verification_documents = VerificationDocumentSerializer(many=True, read_only=True)

    class Meta:
        model = ProviderProfile
        fields = [
            "id",
            "user",
            "user_email",
            "provider_type",
            "display_name",
            "business_name",
            "business_registration_number",
            "contact_phone",
            "contact_email",
            "description",
            "island",
            "island_name",
            "region",
            "region_name",
            "district",
            "district_name",
            "shehia",
            "shehia_name",
            "street_address",
            "verification_status",
            "verified_at",
            "suspension_reason",
            "created_at",
            "updated_at",
            "verification_requests",
            "verification_documents",
        ]
        read_only_fields = [
            "id",
            "user",
            "verification_status",
            "verified_at",
            "suspension_reason",
            "created_at",
            "updated_at",
        ]


def validate_provider_location_and_type(attrs, instance=None):
    provider_type = attrs.get(
        "provider_type", getattr(instance, "provider_type", None)
    )
    business_name = attrs.get(
        "business_name", getattr(instance, "business_name", "")
    )
    island = attrs.get("island", getattr(instance, "island", None))
    region = attrs.get("region", getattr(instance, "region", None))
    district = attrs.get("district", getattr(instance, "district", None))
    shehia = attrs.get("shehia", getattr(instance, "shehia", None))

    if provider_type == ProviderProfile.ProviderType.BUSINESS and not (
        business_name and business_name.strip()
    ):
        raise serializers.ValidationError(
            {"business_name": "Business name is required for business providers."}
        )
    if island and region and region.island_id != island.id:
        raise serializers.ValidationError(
            {"region": "Selected region does not belong to the selected island."}
        )
    if region and district and district.region_id != region.id:
        raise serializers.ValidationError(
            {"district": "Selected district does not belong to the selected region."}
        )
    if district and shehia and shehia.district_id != district.id:
        raise serializers.ValidationError(
            {"shehia": "Selected shehia does not belong to the selected district."}
        )


class ProviderApplySerializer(serializers.ModelSerializer):
    submission_notes = serializers.CharField(
        write_only=True, required=False, allow_blank=True, default=""
    )

    class Meta:
        model = ProviderProfile
        fields = [
            "provider_type",
            "display_name",
            "business_name",
            "business_registration_number",
            "contact_phone",
            "contact_email",
            "description",
            "island",
            "region",
            "district",
            "shehia",
            "street_address",
            "submission_notes",
        ]

    def validate(self, attrs):
        user = self.context["request"].user
        if hasattr(user, "provider_profile"):
            raise serializers.ValidationError(
                "You already have a provider profile registered."
            )
        validate_provider_location_and_type(attrs)
        return attrs

    @transaction.atomic
    def create(self, validated_data):
        submission_notes = validated_data.pop("submission_notes", "")
        user = self.context["request"].user
        profile = ProviderProfile.objects.create(
            user=user,
            verification_status=ProviderProfile.VerificationStatus.PENDING,
            **validated_data,
        )
        VerificationRequest.objects.create(
            provider=profile,
            status=VerificationRequest.Status.PENDING,
            submission_notes=submission_notes,
        )
        return profile


class ProviderUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProviderProfile
        fields = [
            "provider_type",
            "display_name",
            "business_name",
            "business_registration_number",
            "contact_phone",
            "contact_email",
            "description",
            "island",
            "region",
            "district",
            "shehia",
            "street_address",
        ]

    def validate(self, attrs):
        validate_provider_location_and_type(attrs, instance=self.instance)
        return attrs


class ProviderResubmitSerializer(serializers.Serializer):
    submission_notes = serializers.CharField(
        required=False, allow_blank=True, default=""
    )


class VerificationDecisionSerializer(serializers.Serializer):
    decision = serializers.ChoiceField(
        choices=[
            VerificationRequest.Status.APPROVED,
            VerificationRequest.Status.REJECTED,
            VerificationRequest.Status.CORRECTION_REQUIRED,
        ]
    )
    decision_reason = serializers.CharField(required=False, allow_blank=True, default="")

    def validate(self, attrs):
        decision = attrs["decision"]
        reason = attrs.get("decision_reason", "").strip()
        if decision in (
            VerificationRequest.Status.REJECTED,
            VerificationRequest.Status.CORRECTION_REQUIRED,
        ) and not reason:
            raise serializers.ValidationError(
                {
                    "decision_reason": (
                        "A reason is required when rejecting or requesting corrections."
                    )
                }
            )
        return attrs

    @transaction.atomic
    def apply_decision(self, verification_request, admin_user):
        decision = self.validated_data["decision"]
        reason = self.validated_data.get("decision_reason", "").strip()
        now = timezone.now()

        verification_request.status = decision
        verification_request.reviewed_by = admin_user
        verification_request.reviewed_at = now
        verification_request.decision_reason = reason
        verification_request.save(
            update_fields=["status", "reviewed_by", "reviewed_at", "decision_reason"]
        )

        provider = verification_request.provider
        provider.verification_status = decision
        if decision == VerificationRequest.Status.APPROVED:
            provider.verified_at = now
            provider.verified_by = admin_user
            provider.suspension_reason = ""
            # Upgrade customer role to provider once approved
            user = provider.user
            if user.role == User.Role.CUSTOMER:
                user.role = User.Role.PROVIDER
            user.is_verified = True
            user.save(update_fields=["role", "is_verified", "updated_at"])
        provider.save()
        return verification_request


class ProviderSuspendSerializer(serializers.Serializer):
    reason = serializers.CharField(required=True, allow_blank=False)
