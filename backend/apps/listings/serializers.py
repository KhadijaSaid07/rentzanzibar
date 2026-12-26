from django.db import transaction
from django.utils import timezone
from rest_framework import serializers

from apps.audit_logs.models import log_activity
from apps.categories.models import AssetType
from apps.notifications.models import Notification, notify_admins, notify_user
from apps.providers.serializers import PublicProviderSerializer

from .models import Asset, AssetFeature, AssetImage, Favourite

REAPPROVAL_TRIGGER_FIELDS = {
    "title",
    "description",
    "category",
    "asset_type",
    "island",
    "region",
    "district",
    "shehia",
    "price_amount",
    "currency",
    "pricing_period",
    "security_deposit",
    "specifications",
}


class AssetImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = AssetImage
        fields = ["id", "image", "caption", "is_primary", "display_order", "uploaded_at"]
        read_only_fields = ["id", "uploaded_at"]


class AssetFeatureSerializer(serializers.ModelSerializer):
    class Meta:
        model = AssetFeature
        fields = ["id", "name"]
        read_only_fields = ["id"]


class PublicAssetListSerializer(serializers.ModelSerializer):
    """
    Lightweight public rental card representation for browsing & search.
    Never exposes private exact addresses.
    """

    category_name = serializers.CharField(source="category.name", read_only=True)
    category_slug = serializers.CharField(source="category.slug", read_only=True)
    asset_type_name = serializers.CharField(source="asset_type.name", read_only=True)
    tracking_mode = serializers.CharField(source="asset_type.tracking_mode", read_only=True)
    island_name = serializers.CharField(source="island.name", read_only=True)
    region_name = serializers.CharField(source="region.name", read_only=True)
    district_name = serializers.CharField(source="district.name", read_only=True)
    shehia_name = serializers.CharField(source="shehia.name", read_only=True, default="")
    pricing_period_display = serializers.CharField(
        source="get_pricing_period_display", read_only=True
    )
    provider_name = serializers.CharField(source="provider.display_name", read_only=True)
    provider_verified = serializers.BooleanField(
        source="provider.is_approved", read_only=True
    )
    responsible_person = serializers.SerializerMethodField()
    primary_image = serializers.SerializerMethodField()

    class Meta:
        model = Asset
        fields = [
            "id",
            "title",
            "slug",
            "category",
            "category_name",
            "category_slug",
            "asset_type",
            "asset_type_name",
            "tracking_mode",
            "island",
            "island_name",
            "region",
            "region_name",
            "district",
            "district_name",
            "shehia",
            "shehia_name",
            "price_amount",
            "currency",
            "pricing_period",
            "pricing_period_display",
            "security_deposit",
            "delivery_available",
            "total_quantity",
            "available_quantity",
            "is_featured",
            "is_demo",
            "provider",
            "provider_name",
            "provider_verified",
            "responsible_person",
            "primary_image",
            "created_at",
        ]

    def get_responsible_person(self, obj) -> str:
        if obj.responsible_staff_id:
            return obj.responsible_staff.user.full_name
        if obj.responsible_person_name:
            return obj.responsible_person_name
        return obj.provider.display_name

    def get_primary_image(self, obj) -> str | None:
        images = list(obj.images.all())
        if not images:
            return None
        request = self.context.get("request")
        url = images[0].image.url
        return request.build_absolute_uri(url) if request else url


class PublicAssetDetailSerializer(PublicAssetListSerializer):
    """Full public rental detail view including gallery, specifications, and safe provider info."""

    images = AssetImageSerializer(many=True, read_only=True)
    features = AssetFeatureSerializer(many=True, read_only=True)
    provider_info = PublicProviderSerializer(source="provider", read_only=True)

    class Meta(PublicAssetListSerializer.Meta):
        fields = PublicAssetListSerializer.Meta.fields + [
            "description",
            "minimum_rental_duration",
            "delivery_fee",
            "rental_conditions",
            "specifications",
            "images",
            "features",
            "provider_info",
            "approved_at",
        ]


class ProviderAssetSerializer(serializers.ModelSerializer):
    """Serializer used by Approved Providers and Admins to view & manage assets."""

    images = AssetImageSerializer(many=True, read_only=True)
    features = AssetFeatureSerializer(many=True, read_only=True)
    feature_names = serializers.ListField(
        child=serializers.CharField(max_length=120),
        write_only=True,
        required=False,
    )
    submit_for_approval = serializers.BooleanField(
        write_only=True, required=False, default=False
    )
    category_name = serializers.CharField(source="category.name", read_only=True)
    asset_type_name = serializers.CharField(source="asset_type.name", read_only=True)
    island_name = serializers.CharField(source="island.name", read_only=True)
    region_name = serializers.CharField(source="region.name", read_only=True)
    district_name = serializers.CharField(source="district.name", read_only=True)
    shehia_name = serializers.CharField(source="shehia.name", read_only=True, default="")
    provider_name = serializers.CharField(source="provider.display_name", read_only=True)
    responsible_person = serializers.SerializerMethodField()

    class Meta:
        model = Asset
        fields = [
            "id",
            "provider",
            "provider_name",
            "category",
            "category_name",
            "asset_type",
            "asset_type_name",
            "title",
            "slug",
            "description",
            "island",
            "island_name",
            "region",
            "region_name",
            "district",
            "district_name",
            "shehia",
            "shehia_name",
            "exact_address",
            "price_amount",
            "currency",
            "pricing_period",
            "minimum_rental_duration",
            "security_deposit",
            "delivery_available",
            "delivery_fee",
            "rental_conditions",
            "total_quantity",
            "available_quantity",
            "specifications",
            "responsible_staff",
            "responsible_person_name",
            "responsible_person",
            "status",
            "is_featured",
            "is_demo",
            "approved_at",
            "rejection_reason",
            "images",
            "features",
            "feature_names",
            "submit_for_approval",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "provider",
            "slug",
            "status",
            "is_featured",
            "is_demo",
            "approved_at",
            "rejection_reason",
            "created_at",
            "updated_at",
        ]

    def get_responsible_person(self, obj) -> str:
        if obj.responsible_staff_id:
            return obj.responsible_staff.user.full_name
        if obj.responsible_person_name:
            return obj.responsible_person_name
        return obj.provider.display_name

    def validate(self, attrs):
        instance = self.instance
        category = attrs.get("category", getattr(instance, "category", None))
        asset_type = attrs.get("asset_type", getattr(instance, "asset_type", None))
        island = attrs.get("island", getattr(instance, "island", None))
        region = attrs.get("region", getattr(instance, "region", None))
        district = attrs.get("district", getattr(instance, "district", None))
        shehia = attrs.get("shehia", getattr(instance, "shehia", None))
        price_amount = attrs.get("price_amount", getattr(instance, "price_amount", None))
        security_deposit = attrs.get(
            "security_deposit", getattr(instance, "security_deposit", 0)
        )
        delivery_fee = attrs.get("delivery_fee", getattr(instance, "delivery_fee", 0))
        total_quantity = attrs.get(
            "total_quantity", getattr(instance, "total_quantity", 1)
        )
        available_quantity = attrs.get(
            "available_quantity", getattr(instance, "available_quantity", total_quantity)
        )

        if category and asset_type and asset_type.category_id != category.id:
            raise serializers.ValidationError(
                {"asset_type": "Selected asset type does not belong to the chosen category."}
            )
        if island and region and region.island_id != island.id:
            raise serializers.ValidationError(
                {"region": "Selected region does not belong to the chosen island."}
            )
        if region and district and district.region_id != region.id:
            raise serializers.ValidationError(
                {"district": "Selected district does not belong to the chosen region."}
            )
        if district and shehia and shehia.district_id != district.id:
            raise serializers.ValidationError(
                {"shehia": "Selected shehia does not belong to the chosen district."}
            )
        if price_amount is not None and price_amount <= 0:
            raise serializers.ValidationError(
                {"price_amount": "Rental price must be greater than zero."}
            )
        if security_deposit is not None and security_deposit < 0:
            raise serializers.ValidationError(
                {"security_deposit": "Security deposit cannot be negative."}
            )
        if delivery_fee is not None and delivery_fee < 0:
            raise serializers.ValidationError(
                {"delivery_fee": "Delivery fee cannot be negative."}
            )

        if asset_type and asset_type.tracking_mode == AssetType.TrackingMode.INDIVIDUAL:
            if total_quantity != 1 or available_quantity > 1:
                raise serializers.ValidationError(
                    {
                        "total_quantity": (
                            "Individual asset types must have a total quantity of 1."
                        )
                    }
                )
        if total_quantity < 1:
            raise serializers.ValidationError(
                {"total_quantity": "Total quantity must be at least 1."}
            )
        if available_quantity > total_quantity:
            raise serializers.ValidationError(
                {"available_quantity": "Available quantity cannot exceed total quantity."}
            )

        return attrs

    def _sync_features(self, asset, feature_names):
        if feature_names is None:
            return
        cleaned = {name.strip() for name in feature_names if name and name.strip()}
        asset.features.exclude(name__in=cleaned).delete()
        existing = set(asset.features.values_list("name", flat=True))
        for name in cleaned - existing:
            AssetFeature.objects.create(asset=asset, name=name)

    @transaction.atomic
    def create(self, validated_data):
        feature_names = validated_data.pop("feature_names", None)
        submit_for_approval = validated_data.pop("submit_for_approval", False)
        provider = self.context["provider"]

        initial_status = (
            Asset.Status.PENDING_APPROVAL
            if submit_for_approval
            else Asset.Status.DRAFT
        )
        if "available_quantity" not in validated_data:
            validated_data["available_quantity"] = validated_data.get(
                "total_quantity", 1
            )

        asset = Asset.objects.create(
            provider=provider,
            status=initial_status,
            **validated_data,
        )
        self._sync_features(asset, feature_names)
        return asset

    @transaction.atomic
    def update(self, instance, validated_data):
        feature_names = validated_data.pop("feature_names", None)
        submit_for_approval = validated_data.pop("submit_for_approval", False)

        # Detect whether an approved listing had important fields modified
        important_change = any(
            field in validated_data and getattr(instance, field) != validated_data[field]
            for field in REAPPROVAL_TRIGGER_FIELDS
        )

        for field, value in validated_data.items():
            setattr(instance, field, value)

        if instance.status == Asset.Status.APPROVED and important_change:
            instance.status = Asset.Status.PENDING_APPROVAL
            instance.approved_by = None
            instance.approved_at = None
        elif submit_for_approval and instance.status in (
            Asset.Status.DRAFT,
            Asset.Status.REJECTED,
        ):
            instance.status = Asset.Status.PENDING_APPROVAL
            instance.rejection_reason = ""

        instance.save()
        self._sync_features(instance, feature_names)
        return instance


class AdminAssetDecisionSerializer(serializers.Serializer):
    decision = serializers.ChoiceField(
        choices=[
            Asset.Status.APPROVED,
            Asset.Status.REJECTED,
            Asset.Status.SUSPENDED,
        ]
    )
    reason = serializers.CharField(required=False, allow_blank=True, default="")
    is_featured = serializers.BooleanField(required=False)

    def validate(self, attrs):
        decision = attrs["decision"]
        reason = attrs.get("reason", "").strip()
        if decision in (Asset.Status.REJECTED, Asset.Status.SUSPENDED) and not reason:
            raise serializers.ValidationError(
                {"reason": "A reason is required when rejecting or suspending a listing."}
            )
        return attrs

    def apply_decision(self, asset, admin_user):
        decision = self.validated_data["decision"]
        reason = self.validated_data.get("reason", "").strip()

        asset.status = decision
        if decision == Asset.Status.APPROVED:
            asset.approved_by = admin_user
            asset.approved_at = timezone.now()
            asset.rejection_reason = ""
        else:
            asset.rejection_reason = reason
            asset.is_featured = False

        if "is_featured" in self.validated_data and decision == Asset.Status.APPROVED:
            asset.is_featured = self.validated_data["is_featured"]

        asset.save()
        notify_user(
            recipient=asset.provider.user,
            category=Notification.Category.LISTING,
            title=f"Listing {decision.title()}: {asset.title}",
            message=reason or f"Your listing '{asset.title}' is now {decision}.",
        )
        notify_admins(
            category=Notification.Category.LISTING,
            title=f"Listing {decision.title()}: {asset.title}",
            message=f"Moderated by {admin_user.email}. {reason}".strip(),
        )
        log_activity(
            actor=admin_user,
            action=f"listing_{decision}",
            target_type="Asset",
            target_id=asset.id,
            description=f"Listing '{asset.title}' marked as {decision}. {reason}".strip(),
        )
        return asset


class FavouriteSerializer(serializers.ModelSerializer):
    asset_detail = PublicAssetListSerializer(source="asset", read_only=True)

    class Meta:
        model = Favourite
        fields = ["id", "asset", "asset_detail", "created_at"]
        read_only_fields = ["id", "created_at"]

    def validate_asset(self, value):
        if (
            value.status != Asset.Status.APPROVED
            or not value.provider.is_approved
        ):
            raise serializers.ValidationError(
                "Only approved marketplace listings can be added to favourites."
            )
        return value
