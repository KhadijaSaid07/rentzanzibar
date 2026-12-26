from django.db import transaction
from django.db.models import Q
from django.utils import timezone
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import parsers, status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.accounts.permissions import IsAdminOrSuperAdmin
from apps.audit_logs.models import log_activity
from apps.bookings.models import Booking, BookingStatusHistory
from apps.bookings.services import get_available_quantity
from apps.listings.models import Asset
from apps.notifications.models import Notification, notify_user

from .models import Payment, Refund, SecurityDeposit
from .serializers import (
    PaymentSerializer,
    PaymentVerifySerializer,
    RefundSerializer,
    SecurityDepositSerializer,
)


@extend_schema_view(
    list=extend_schema(summary="List payments (scoped by role)", tags=["Payments & Deposits"]),
    retrieve=extend_schema(summary="Get payment details", tags=["Payments & Deposits"]),
    create=extend_schema(summary="Submit manual payment reference & proof", tags=["Payments & Deposits"]),
)
class PaymentViewSet(viewsets.ModelViewSet):
    serializer_class = PaymentSerializer
    permission_classes = [IsAuthenticated]
    parser_classes = [parsers.JSONParser, parsers.MultiPartParser, parsers.FormParser]
    http_method_names = ["get", "post", "head", "options"]
    filterset_fields = ["status", "payment_method", "booking"]
    search_fields = ["transaction_reference", "booking__booking_reference", "customer__email"]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Payment.objects.none()
        user = self.request.user
        qs = Payment.objects.select_related("booking", "customer", "provider")
        if user.is_platform_admin:
            return qs
        return qs.filter(Q(customer=user) | Q(provider__user=user))

    @extend_schema(
        summary="Administrator verifies or rejects a submitted payment",
        request=PaymentVerifySerializer,
        responses={200: PaymentSerializer},
        tags=["Payments & Deposits"],
    )
    @action(
        detail=True,
        methods=["post"],
        url_path="verify",
        permission_classes=[IsAdminOrSuperAdmin],
    )
    @transaction.atomic
    def verify_payment(self, request, pk=None):
        payment = self.get_object()
        if payment.status != Payment.Status.PENDING_VERIFICATION:
            return Response(
                {"detail": "This payment has already been processed."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = PaymentVerifySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        decision = serializer.validated_data["decision"]
        note = serializer.validated_data.get("verification_note", "")
        booking = payment.booking

        if decision == "verify":
            # Lock the asset and ensure availability still holds before confirming booking
            locked_asset = Asset.objects.select_for_update().get(pk=booking.asset_id)
            available = get_available_quantity(
                locked_asset, booking.start_date, booking.end_date, exclude_booking_id=booking.id
            )
            if booking.quantity > available:
                return Response(
                    {"detail": "Cannot confirm booking: dates are no longer available."},
                    status=status.HTTP_409_CONFLICT,
                )

            payment.status = Payment.Status.VERIFIED
            payment.verified_by = request.user
            payment.verified_at = timezone.now()
            payment.verification_note = note
            payment.save()

            old_status = booking.status
            booking.status = Booking.Status.CONFIRMED
            booking.save(update_fields=["status", "updated_at"])
            BookingStatusHistory.objects.create(
                booking=booking,
                from_status=old_status,
                to_status=Booking.Status.CONFIRMED,
                changed_by=request.user,
                note=f"Payment {payment.transaction_reference} verified by admin.",
            )

            # Record refundable security deposit separately from rental income
            if payment.security_deposit_amount > 0:
                SecurityDeposit.objects.get_or_create(
                    booking=booking,
                    defaults={
                        "payment": payment,
                        "currency": payment.currency,
                        "held_amount": payment.security_deposit_amount,
                        "status": SecurityDeposit.Status.HELD,
                    },
                )

            notify_user(
                recipient=booking.customer,
                category=Notification.Category.BOOKING,
                title=f"Booking Confirmed: {booking.booking_reference}",
                message="Your payment has been verified and your rental dates are now confirmed.",
            )
            notify_user(
                recipient=booking.provider.user,
                category=Notification.Category.BOOKING,
                title=f"Payment Verified: {booking.booking_reference}",
                message=f"Rental confirmed for {booking.asset.title} ({booking.start_date} to {booking.end_date}).",
            )
            log_activity(
                actor=request.user,
                action="payment_verified",
                target_type="Payment",
                target_id=payment.id,
                description=f"Verified payment {payment.transaction_reference} ({payment.total_paid} {payment.currency}).",
            )
        else:
            payment.status = Payment.Status.REJECTED
            payment.verified_by = request.user
            payment.verified_at = timezone.now()
            payment.verification_note = note
            payment.save()

            old_status = booking.status
            booking.status = Booking.Status.AWAITING_PAYMENT
            booking.save(update_fields=["status", "updated_at"])
            BookingStatusHistory.objects.create(
                booking=booking,
                from_status=old_status,
                to_status=Booking.Status.AWAITING_PAYMENT,
                changed_by=request.user,
                note=f"Payment rejected: {note}",
            )
            notify_user(
                recipient=booking.customer,
                category=Notification.Category.BOOKING,
                title=f"Payment Rejected: {booking.booking_reference}",
                message=f"Your payment reference could not be verified: {note}",
            )
            log_activity(
                actor=request.user,
                action="payment_rejected",
                target_type="Payment",
                target_id=payment.id,
                description=f"Rejected payment {payment.transaction_reference}: {note}",
            )

        return Response(PaymentSerializer(payment).data)


@extend_schema_view(
    list=extend_schema(summary="List refundable security deposits", tags=["Payments & Deposits"]),
    retrieve=extend_schema(summary="Get security deposit details", tags=["Payments & Deposits"]),
)
class SecurityDepositViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = SecurityDepositSerializer
    permission_classes = [IsAuthenticated]
    filterset_fields = ["status"]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return SecurityDeposit.objects.none()
        user = self.request.user
        qs = SecurityDeposit.objects.select_related("booking", "payment")
        if user.is_platform_admin:
            return qs
        return qs.filter(Q(booking__customer=user) | Q(booking__provider__user=user))


@extend_schema_view(
    list=extend_schema(summary="List refunds", tags=["Payments & Deposits"]),
    create=extend_schema(summary="Create refund record (Admin)", tags=["Payments & Deposits"]),
)
class RefundViewSet(viewsets.ModelViewSet):
    serializer_class = RefundSerializer
    http_method_names = ["get", "post", "head", "options"]

    def get_permissions(self):
        if self.action == "create":
            return [IsAdminOrSuperAdmin()]
        return [IsAuthenticated()]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Refund.objects.none()
        user = self.request.user
        qs = Refund.objects.select_related("booking", "payment")
        if user.is_platform_admin:
            return qs
        return qs.filter(Q(booking__customer=user) | Q(booking__provider__user=user))

    def perform_create(self, serializer):
        refund = serializer.save(
            status=Refund.Status.PROCESSED,
            processed_by=self.request.user,
            processed_at=timezone.now(),
        )
        log_activity(
            actor=self.request.user,
            action="refund_processed",
            target_type="Refund",
            target_id=refund.id,
            description=f"Processed refund of {refund.amount} {refund.currency} for {refund.booking.booking_reference}.",
        )
