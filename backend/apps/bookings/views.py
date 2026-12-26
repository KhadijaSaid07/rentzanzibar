from datetime import date

from django.db import transaction
from django.db.models import Q
from drf_spectacular.utils import OpenApiParameter, extend_schema, extend_schema_view
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.listings.models import Asset
from apps.providers.models import ProviderProfile

from .models import AvailabilityBlock, Booking, BookingStatusHistory
from .serializers import (
    AvailabilityBlockSerializer,
    BookingSerializer,
    BookingTransitionSerializer,
    ProviderDecisionSerializer,
)
from .services import calculate_booking_pricing, get_available_quantity


class CheckAvailabilityView(APIView):
    """
    Public endpoint to check date & quantity availability and calculate
    estimated rental pricing before logging in or submitting a booking.
    """

    permission_classes = [AllowAny]

    @extend_schema(
        summary="Check real-time availability and pricing for an approved listing",
        parameters=[
            OpenApiParameter(name="asset", required=True, type=int),
            OpenApiParameter(name="start_date", required=True, type=str),
            OpenApiParameter(name="end_date", required=True, type=str),
            OpenApiParameter(name="quantity", required=False, type=int),
            OpenApiParameter(name="delivery_requested", required=False, type=bool),
        ],
        responses={200: dict},
        tags=["Bookings & Availability"],
    )
    def get(self, request):
        asset_id = request.query_params.get("asset")
        start_raw = request.query_params.get("start_date")
        end_raw = request.query_params.get("end_date")
        qty_raw = request.query_params.get("quantity", "1")
        delivery_raw = request.query_params.get("delivery_requested", "false")

        if not (asset_id and start_raw and end_raw):
            return Response(
                {"detail": "asset, start_date, and end_date query parameters are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            start_date = date.fromisoformat(start_raw)
            end_date = date.fromisoformat(end_raw)
            quantity = int(qty_raw)
        except ValueError:
            return Response(
                {"detail": "Invalid date format (use YYYY-MM-DD) or quantity."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if end_date < start_date or quantity < 1:
            return Response(
                {"detail": "End date must be on or after start date, and quantity >= 1."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        asset = Asset.objects.filter(
            id=asset_id,
            status=Asset.Status.APPROVED,
            provider__verification_status=ProviderProfile.VerificationStatus.APPROVED,
        ).first()
        if not asset:
            return Response(
                {"detail": "Approved rental asset not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        available_qty = get_available_quantity(asset, start_date, end_date)
        delivery_requested = delivery_raw.lower() in ("true", "1", "yes")
        pricing = calculate_booking_pricing(
            asset, start_date, end_date, quantity, delivery_requested=delivery_requested
        )

        return Response(
            {
                "asset": asset.id,
                "start_date": start_date.isoformat(),
                "end_date": end_date.isoformat(),
                "requested_quantity": quantity,
                "total_quantity": asset.total_quantity,
                "available_quantity": available_qty,
                "available": available_qty >= quantity,
                "rental_days": pricing["rental_days"],
                "unit_price": str(pricing["unit_price"]),
                "rental_subtotal": str(pricing["rental_subtotal"]),
                "delivery_fee": str(pricing["delivery_fee"]),
                "security_deposit": str(pricing["security_deposit"]),
                "total_amount": str(pricing["total_amount"]),
                "currency": pricing["currency"],
            }
        )


@extend_schema_view(
    list=extend_schema(summary="List bookings (scoped by role)", tags=["Bookings & Availability"]),
    retrieve=extend_schema(summary="Get booking details", tags=["Bookings & Availability"]),
    create=extend_schema(summary="Submit a rental booking request", tags=["Bookings & Availability"]),
)
class BookingViewSet(viewsets.ModelViewSet):
    serializer_class = BookingSerializer
    permission_classes = [IsAuthenticated]
    http_method_names = ["get", "post", "head", "options"]
    filterset_fields = ["status", "asset", "provider"]
    search_fields = ["booking_reference", "asset__title", "customer__email"]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Booking.objects.none()
        user = self.request.user
        base = Booking.objects.select_related(
            "asset", "provider", "customer"
        ).prefetch_related("status_history", "status_history__changed_by")
        if user.is_platform_admin:
            return base
        return base.filter(Q(customer=user) | Q(provider__user=user))

    @extend_schema(
        summary="Provider approves or rejects a pending booking request",
        request=ProviderDecisionSerializer,
        responses={200: BookingSerializer},
        tags=["Bookings & Availability"],
    )
    @action(detail=True, methods=["post"], url_path="provider-decision")
    @transaction.atomic
    def provider_decision(self, request, pk=None):
        booking = self.get_object()
        if booking.provider.user_id != request.user.id and not request.user.is_platform_admin:
            return Response(
                {"detail": "Only the owning provider can respond to this booking request."},
                status=status.HTTP_403_FORBIDDEN,
            )
        if booking.status != Booking.Status.PENDING:
            return Response(
                {"detail": "Only pending booking requests can be approved or rejected."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = ProviderDecisionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        decision = serializer.validated_data["decision"]
        notes = serializer.validated_data.get("provider_notes", "")

        old_status = booking.status
        if decision == "approve":
            # Verify availability still holds before requesting payment
            available = get_available_quantity(
                booking.asset, booking.start_date, booking.end_date, exclude_booking_id=booking.id
            )
            if booking.quantity > available:
                return Response(
                    {"detail": f"Insufficient availability ({available} left) for these dates."},
                    status=status.HTTP_409_CONFLICT,
                )
            booking.status = Booking.Status.AWAITING_PAYMENT
        else:
            booking.status = Booking.Status.REJECTED

        booking.provider_notes = notes
        booking.save(update_fields=["status", "provider_notes", "updated_at"])
        BookingStatusHistory.objects.create(
            booking=booking,
            from_status=old_status,
            to_status=booking.status,
            changed_by=request.user,
            note=notes or f"Provider {decision}d booking request.",
        )
        return Response(BookingSerializer(booking).data)

    @extend_schema(
        summary="Confirm a booking with database row locking to prevent double-booking",
        request=None,
        responses={200: BookingSerializer},
        tags=["Bookings & Availability"],
    )
    @action(detail=True, methods=["post"], url_path="confirm")
    @transaction.atomic
    def confirm(self, request, pk=None):
        booking = self.get_object()
        if booking.provider.user_id != request.user.id and not request.user.is_platform_admin:
            return Response(
                {"detail": "Only the owning provider or an administrator can confirm bookings."},
                status=status.HTTP_403_FORBIDDEN,
            )
        if booking.status not in (
            Booking.Status.APPROVED,
            Booking.Status.AWAITING_PAYMENT,
            Booking.Status.PAYMENT_VERIFICATION,
        ):
            return Response(
                {"detail": "Booking is not in a confirmable state."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Row-level lock on the Asset protects against concurrent confirmation races
        locked_asset = Asset.objects.select_for_update().get(pk=booking.asset_id)
        available = get_available_quantity(
            locked_asset, booking.start_date, booking.end_date, exclude_booking_id=booking.id
        )
        if booking.quantity > available:
            return Response(
                {
                    "detail": (
                        f"Cannot confirm booking: only {available} unit(s) remain "
                        f"available for {booking.start_date} to {booking.end_date}."
                    )
                },
                status=status.HTTP_409_CONFLICT,
            )

        old_status = booking.status
        booking.status = Booking.Status.CONFIRMED
        booking.save(update_fields=["status", "updated_at"])
        BookingStatusHistory.objects.create(
            booking=booking,
            from_status=old_status,
            to_status=Booking.Status.CONFIRMED,
            changed_by=request.user,
            note="Booking confirmed and dates/quantity reserved.",
        )
        return Response(BookingSerializer(booking).data)

    @extend_schema(
        summary="Transition booking status (handover, return, overdue, complete, cancel, dispute)",
        request=BookingTransitionSerializer,
        responses={200: BookingSerializer},
        tags=["Bookings & Availability"],
    )
    @action(detail=True, methods=["post"], url_path="transition")
    @transaction.atomic
    def transition(self, request, pk=None):
        booking = self.get_object()
        serializer = BookingTransitionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        target_status = serializer.validated_data["status"]
        note = serializer.validated_data.get("note", "")
        is_owner_or_admin = (
            booking.provider.user_id == request.user.id or request.user.is_platform_admin
        )
        is_customer = booking.customer_id == request.user.id

        # Customers can cancel pending/awaiting_payment or open a dispute; owners/admins manage handover/return
        if target_status == Booking.Status.CANCELLED:
            if not (is_customer or is_owner_or_admin):
                return Response(status=status.HTTP_403_FORBIDDEN)
            if booking.status in (Booking.Status.ACTIVE, Booking.Status.COMPLETED):
                return Response(
                    {"detail": "Active or completed rentals cannot be cancelled."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            booking.cancellation_reason = note
            if "cancellation_fee" in serializer.validated_data:
                booking.cancellation_fee = serializer.validated_data["cancellation_fee"]
        elif target_status == Booking.Status.DISPUTED:
            if not (is_customer or is_owner_or_admin):
                return Response(status=status.HTTP_403_FORBIDDEN)
        else:
            if not is_owner_or_admin:
                return Response(
                    {"detail": "Only the provider or an administrator can update rental progress."},
                    status=status.HTTP_403_FORBIDDEN,
                )
            if "late_return_fee" in serializer.validated_data:
                booking.late_return_fee = serializer.validated_data["late_return_fee"]

        old_status = booking.status
        booking.status = target_status
        booking.save()
        BookingStatusHistory.objects.create(
            booking=booking,
            from_status=old_status,
            to_status=target_status,
            changed_by=request.user,
            note=note or f"Status updated to {target_status}.",
        )
        return Response(BookingSerializer(booking).data)


@extend_schema_view(
    list=extend_schema(summary="List availability blocks (public by asset)", tags=["Bookings & Availability"]),
    create=extend_schema(summary="Create manual block or maintenance window (Provider)", tags=["Bookings & Availability"]),
    destroy=extend_schema(summary="Remove availability block (Provider)", tags=["Bookings & Availability"]),
)
class AvailabilityBlockViewSet(viewsets.ModelViewSet):
    serializer_class = AvailabilityBlockSerializer
    http_method_names = ["get", "post", "delete", "head", "options"]
    filterset_fields = ["asset", "block_type"]

    def get_permissions(self):
        if self.action in ("list", "retrieve"):
            return [AllowAny()]
        return [IsAuthenticated()]

    def get_queryset(self):
        return AvailabilityBlock.objects.select_related("asset").all()

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        asset = serializer.validated_data["asset"]
        if asset.provider.user_id != request.user.id and not request.user.is_platform_admin:
            return Response(
                {"detail": "You can only block dates on your own rental assets."},
                status=status.HTTP_403_FORBIDDEN,
            )
        serializer.save(created_by=request.user)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    def destroy(self, request, *args, **kwargs):
        block = self.get_object()
        if block.asset.provider.user_id != request.user.id and not request.user.is_platform_admin:
            return Response(
                {"detail": "You can only remove blocks on your own rental assets."},
                status=status.HTTP_403_FORBIDDEN,
            )
        return super().destroy(request, *args, **kwargs)
