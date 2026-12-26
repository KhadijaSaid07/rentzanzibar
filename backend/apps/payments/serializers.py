from decimal import Decimal

from django.db import transaction
from rest_framework import serializers

from apps.audit_logs.models import log_activity
from apps.bookings.models import Booking, BookingStatusHistory
from apps.notifications.models import Notification, notify_admins

from .models import Payment, Refund, SecurityDeposit

DEFAULT_COMMISSION_RATE = Decimal("10.00")


class PaymentSerializer(serializers.ModelSerializer):
    booking_reference = serializers.CharField(
        source="booking.booking_reference", read_only=True
    )
    customer_email = serializers.EmailField(source="customer.email", read_only=True)
    provider_name = serializers.CharField(source="provider.display_name", read_only=True)
    status_display = serializers.CharField(source="get_status_display", read_only=True)

    class Meta:
        model = Payment
        fields = [
            "id",
            "booking",
            "booking_reference",
            "customer",
            "customer_email",
            "provider",
            "provider_name",
            "payment_method",
            "transaction_reference",
            "proof_document",
            "currency",
            "rental_amount",
            "delivery_fee",
            "security_deposit_amount",
            "total_paid",
            "commission_rate",
            "commission_amount",
            "owner_earnings",
            "status",
            "status_display",
            "verified_by",
            "verified_at",
            "verification_note",
            "created_at",
        ]
        read_only_fields = [
            "id",
            "customer",
            "provider",
            "currency",
            "rental_amount",
            "delivery_fee",
            "security_deposit_amount",
            "total_paid",
            "commission_rate",
            "commission_amount",
            "owner_earnings",
            "status",
            "verified_by",
            "verified_at",
            "verification_note",
            "created_at",
        ]

    def validate(self, attrs):
        booking = attrs["booking"]
        user = self.context["request"].user
        if booking.customer_id != user.id:
            raise serializers.ValidationError(
                {"booking": "You can only submit payment for your own booking."}
            )
        if booking.status not in (
            Booking.Status.AWAITING_PAYMENT,
            Booking.Status.APPROVED,
        ):
            raise serializers.ValidationError(
                {"booking": "This booking is not currently awaiting payment."}
            )
        return attrs

    @transaction.atomic
    def create(self, validated_data):
        booking = validated_data["booking"]
        user = self.context["request"].user

        # Commission applies to rental income ONLY, never to refundable security deposits
        rental_amount = Decimal(booking.rental_subtotal)
        delivery_fee = Decimal(booking.delivery_fee)
        deposit_amount = Decimal(booking.security_deposit)
        total_paid = rental_amount + delivery_fee + deposit_amount

        commission_amount = (rental_amount * DEFAULT_COMMISSION_RATE / Decimal("100")).quantize(
            Decimal("0.01")
        )
        owner_earnings = (rental_amount + delivery_fee) - commission_amount

        payment = Payment.objects.create(
            customer=user,
            provider=booking.provider,
            currency=booking.currency,
            rental_amount=rental_amount,
            delivery_fee=delivery_fee,
            security_deposit_amount=deposit_amount,
            total_paid=total_paid,
            commission_rate=DEFAULT_COMMISSION_RATE,
            commission_amount=commission_amount,
            owner_earnings=owner_earnings,
            status=Payment.Status.PENDING_VERIFICATION,
            **validated_data,
        )

        old_status = booking.status
        booking.status = Booking.Status.PAYMENT_VERIFICATION
        booking.save(update_fields=["status", "updated_at"])
        BookingStatusHistory.objects.create(
            booking=booking,
            from_status=old_status,
            to_status=Booking.Status.PAYMENT_VERIFICATION,
            changed_by=user,
            note=f"Customer submitted payment reference {payment.transaction_reference}.",
        )
        notify_admins(
            category=Notification.Category.BOOKING,
            title=f"Payment Verification Needed: {booking.booking_reference}",
            message=f"{user.email} submitted {total_paid} {booking.currency} (Ref: {payment.transaction_reference}).",
        )
        log_activity(
            actor=user,
            action="payment_submitted",
            target_type="Payment",
            target_id=payment.id,
            description=f"Submitted payment {payment.transaction_reference} for booking {booking.booking_reference}.",
        )
        return payment


class PaymentVerifySerializer(serializers.Serializer):
    decision = serializers.ChoiceField(choices=["verify", "reject"])
    verification_note = serializers.CharField(required=False, allow_blank=True, default="")

    def validate(self, attrs):
        if attrs["decision"] == "reject" and not attrs.get("verification_note", "").strip():
            raise serializers.ValidationError(
                {"verification_note": "A reason is required when rejecting a payment."}
            )
        return attrs


class SecurityDepositSerializer(serializers.ModelSerializer):
    booking_reference = serializers.CharField(
        source="booking.booking_reference", read_only=True
    )

    class Meta:
        model = SecurityDeposit
        fields = [
            "id",
            "booking",
            "booking_reference",
            "payment",
            "currency",
            "held_amount",
            "deducted_amount",
            "refunded_amount",
            "status",
            "notes",
            "updated_at",
        ]
        read_only_fields = ["id", "booking", "payment", "currency", "held_amount", "updated_at"]


class RefundSerializer(serializers.ModelSerializer):
    booking_reference = serializers.CharField(
        source="booking.booking_reference", read_only=True
    )

    class Meta:
        model = Refund
        fields = [
            "id",
            "booking",
            "booking_reference",
            "payment",
            "amount",
            "currency",
            "reason",
            "status",
            "processed_by",
            "processed_at",
            "created_at",
        ]
        read_only_fields = ["id", "status", "processed_by", "processed_at", "created_at"]
