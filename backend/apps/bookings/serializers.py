from django.db import transaction
from django.utils import timezone
from rest_framework import serializers

from apps.listings.models import Asset
from apps.providers.models import ProviderProfile

from .models import AvailabilityBlock, Booking, BookingStatusHistory
from .services import calculate_booking_pricing, get_available_quantity


class AvailabilityBlockSerializer(serializers.ModelSerializer):
    asset_title = serializers.CharField(source="asset.title", read_only=True)
    block_type_display = serializers.CharField(
        source="get_block_type_display", read_only=True
    )

    class Meta:
        model = AvailabilityBlock
        fields = [
            "id",
            "asset",
            "asset_title",
            "block_type",
            "block_type_display",
            "start_date",
            "end_date",
            "blocked_quantity",
            "reason",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]

    def validate(self, attrs):
        start_date = attrs.get("start_date")
        end_date = attrs.get("end_date")
        asset = attrs.get("asset")
        qty = attrs.get("blocked_quantity", 1)

        if end_date < start_date:
            raise serializers.ValidationError(
                {"end_date": "End date must be on or after start date."}
            )
        if asset and qty > asset.total_quantity:
            raise serializers.ValidationError(
                {
                    "blocked_quantity": (
                        f"Blocked quantity cannot exceed total asset quantity ({asset.total_quantity})."
                    )
                }
            )
        return attrs


class BookingStatusHistorySerializer(serializers.ModelSerializer):
    changed_by_email = serializers.EmailField(
        source="changed_by.email", read_only=True, default=None
    )

    class Meta:
        model = BookingStatusHistory
        fields = [
            "id",
            "from_status",
            "to_status",
            "changed_by_email",
            "note",
            "changed_at",
        ]


class BookingSerializer(serializers.ModelSerializer):
    asset_title = serializers.CharField(source="asset.title", read_only=True)
    provider_name = serializers.CharField(source="provider.display_name", read_only=True)
    customer_email = serializers.EmailField(source="customer.email", read_only=True)
    status_display = serializers.CharField(source="get_status_display", read_only=True)
    status_history = BookingStatusHistorySerializer(many=True, read_only=True)

    class Meta:
        model = Booking
        fields = [
            "id",
            "booking_reference",
            "asset",
            "asset_title",
            "provider",
            "provider_name",
            "customer",
            "customer_email",
            "start_date",
            "end_date",
            "quantity",
            "currency",
            "unit_price",
            "rental_days",
            "rental_subtotal",
            "delivery_requested",
            "delivery_fee",
            "security_deposit",
            "late_return_fee",
            "cancellation_fee",
            "total_amount",
            "status",
            "status_display",
            "customer_notes",
            "provider_notes",
            "cancellation_reason",
            "status_history",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "booking_reference",
            "provider",
            "customer",
            "currency",
            "unit_price",
            "rental_days",
            "rental_subtotal",
            "delivery_fee",
            "security_deposit",
            "late_return_fee",
            "cancellation_fee",
            "total_amount",
            "status",
            "provider_notes",
            "cancellation_reason",
            "created_at",
            "updated_at",
        ]

    def validate(self, attrs):
        asset = attrs["asset"]
        start_date = attrs["start_date"]
        end_date = attrs["end_date"]
        quantity = attrs.get("quantity", 1)
        user = self.context["request"].user

        if (
            asset.status != Asset.Status.APPROVED
            or asset.provider.verification_status
            != ProviderProfile.VerificationStatus.APPROVED
        ):
            raise serializers.ValidationError(
                {"asset": "Only approved listings from verified providers can be booked."}
            )

        if asset.provider.user_id == user.id:
            raise serializers.ValidationError(
                {"asset": "You cannot submit a rental request for your own listing."}
            )

        today = timezone.localdate()
        if start_date < today:
            raise serializers.ValidationError(
                {"start_date": "Start date cannot be in the past."}
            )
        if end_date < start_date:
            raise serializers.ValidationError(
                {"end_date": "End date must be on or after start date."}
            )
        if quantity < 1:
            raise serializers.ValidationError(
                {"quantity": "Quantity must be at least 1."}
            )

        available_qty = get_available_quantity(asset, start_date, end_date)
        if quantity > available_qty:
            raise serializers.ValidationError(
                {
                    "quantity": (
                        f"Only {available_qty} unit(s) available for the selected dates."
                    )
                }
            )
        return attrs

    @transaction.atomic
    def create(self, validated_data):
        asset = validated_data["asset"]
        user = self.context["request"].user
        pricing = calculate_booking_pricing(
            asset=asset,
            start_date=validated_data["start_date"],
            end_date=validated_data["end_date"],
            quantity=validated_data.get("quantity", 1),
            delivery_requested=validated_data.get("delivery_requested", False),
        )
        booking = Booking.objects.create(
            provider=asset.provider,
            customer=user,
            status=Booking.Status.PENDING,
            **pricing,
            **validated_data,
        )
        BookingStatusHistory.objects.create(
            booking=booking,
            from_status="",
            to_status=Booking.Status.PENDING,
            changed_by=user,
            note="Customer submitted rental request.",
        )
        return booking


class ProviderDecisionSerializer(serializers.Serializer):
    decision = serializers.ChoiceField(choices=["approve", "reject"])
    provider_notes = serializers.CharField(required=False, allow_blank=True, default="")

    def validate(self, attrs):
        if attrs["decision"] == "reject" and not attrs.get("provider_notes", "").strip():
            raise serializers.ValidationError(
                {"provider_notes": "Please provide a reason when rejecting a request."}
            )
        return attrs


class BookingTransitionSerializer(serializers.Serializer):
    status = serializers.ChoiceField(
        choices=[
            Booking.Status.ACTIVE,
            Booking.Status.RETURN_PENDING,
            Booking.Status.OVERDUE,
            Booking.Status.COMPLETED,
            Booking.Status.CANCELLED,
            Booking.Status.DISPUTED,
        ]
    )
    note = serializers.CharField(required=False, allow_blank=True, default="")
    late_return_fee = serializers.DecimalField(
        max_digits=12, decimal_places=2, required=False, min_value=0
    )
    cancellation_fee = serializers.DecimalField(
        max_digits=12, decimal_places=2, required=False, min_value=0
    )
