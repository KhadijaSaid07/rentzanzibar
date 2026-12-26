import csv
from datetime import date
from decimal import Decimal

from django.db.models import Count, Sum
from django.http import HttpResponse
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import User
from apps.accounts.permissions import IsAdminOrSuperAdmin
from apps.bookings.models import Booking
from apps.listings.models import Asset
from apps.payments.models import Payment, Refund
from apps.providers.models import ProviderProfile
from apps.reviews.models import Complaint


def apply_date_filters(qs, field_name, start_raw, end_raw):
    try:
        if start_raw:
            qs = qs.filter(**{f"{field_name}__date__gte": date.fromisoformat(start_raw)})
        if end_raw:
            qs = qs.filter(**{f"{field_name}__date__lte": date.fromisoformat(end_raw)})
    except ValueError:
        pass
    return qs


class AdminPlatformReportView(APIView):
    """Real database analytics for administrators with optional date range filters."""

    permission_classes = [IsAdminOrSuperAdmin]

    @extend_schema(
        summary="Get real-time platform, regional, and category reports (Admin)",
        parameters=[
            OpenApiParameter(name="start_date", required=False, type=str),
            OpenApiParameter(name="end_date", required=False, type=str),
        ],
        responses={200: dict},
        tags=["Reports"],
    )
    def get(self, request):
        start_raw = request.query_params.get("start_date")
        end_raw = request.query_params.get("end_date")

        bookings_qs = apply_date_filters(Booking.objects.all(), "created_at", start_raw, end_raw)
        payments_qs = apply_date_filters(
            Payment.objects.filter(status=Payment.Status.VERIFIED),
            "verified_at",
            start_raw,
            end_raw,
        )
        refunds_qs = apply_date_filters(Refund.objects.all(), "created_at", start_raw, end_raw)

        regional_perf = list(
            Asset.objects.filter(status=Asset.Status.APPROVED)
            .values("region__name", "island__name")
            .annotate(listings_count=Count("id"))
            .order_by("-listings_count")
        )
        category_perf = list(
            Asset.objects.filter(status=Asset.Status.APPROVED)
            .values("category__name")
            .annotate(listings_count=Count("id"))
            .order_by("-listings_count")
        )

        return Response(
            {
                "users_total": User.objects.count(),
                "verified_providers": ProviderProfile.objects.filter(
                    verification_status=ProviderProfile.VerificationStatus.APPROVED
                ).count(),
                "pending_verifications": ProviderProfile.objects.filter(
                    verification_status=ProviderProfile.VerificationStatus.PENDING
                ).count(),
                "approved_listings": Asset.objects.filter(
                    status=Asset.Status.APPROVED
                ).count(),
                "rejected_listings": Asset.objects.filter(
                    status=Asset.Status.REJECTED
                ).count(),
                "bookings_count": bookings_qs.count(),
                "verified_payments_total": str(
                    payments_qs.aggregate(total=Sum("total_paid")).get("total")
                    or Decimal("0.00")
                ),
                "platform_commissions_total": str(
                    payments_qs.aggregate(total=Sum("commission_amount")).get("total")
                    or Decimal("0.00")
                ),
                "refunds_total": str(
                    refunds_qs.aggregate(total=Sum("amount")).get("total")
                    or Decimal("0.00")
                ),
                "open_complaints": Complaint.objects.filter(
                    status=Complaint.Status.OPEN
                ).count(),
                "regional_performance": regional_perf,
                "category_performance": category_perf,
            }
        )


class ExportBookingsCSVView(APIView):
    """Exports real bookings as an Excel-compatible CSV file (scoped by role)."""

    permission_classes = [IsAuthenticated]

    @extend_schema(
        summary="Export bookings to CSV/Excel",
        responses={200: bytes},
        tags=["Reports"],
    )
    def get(self, request):
        user = request.user
        qs = Booking.objects.select_related("asset", "provider", "customer")
        if not user.is_platform_admin:
            qs = qs.filter(provider__user=user)
        qs = apply_date_filters(
            qs,
            "created_at",
            request.query_params.get("start_date"),
            request.query_params.get("end_date"),
        )

        response = HttpResponse(content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="rentzanzibar-bookings.csv"'
        writer = csv.writer(response)
        writer.writerow(
            [
                "Reference",
                "Asset",
                "Provider",
                "Customer",
                "Start Date",
                "End Date",
                "Quantity",
                "Rental Subtotal",
                "Deposit",
                "Total",
                "Currency",
                "Status",
            ]
        )
        for b in qs:
            writer.writerow(
                [
                    b.booking_reference,
                    b.asset.title,
                    b.provider.display_name,
                    b.customer.email,
                    b.start_date,
                    b.end_date,
                    b.quantity,
                    b.rental_subtotal,
                    b.security_deposit,
                    b.total_amount,
                    b.currency,
                    b.status,
                ]
            )
        return response
