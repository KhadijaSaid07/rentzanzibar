from decimal import Decimal

from django.db import transaction
from django.db.models import Sum
from django.utils import timezone
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import serializers, status, viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.bookings.models import AvailabilityBlock, Booking
from apps.listings.models import Asset
from apps.payments.models import Payment, SecurityDeposit
from apps.staff.models import get_provider_for_user

from .models import BusinessExpense, MaintenanceRecord


class MaintenanceRecordSerializer(serializers.ModelSerializer):
    asset_title = serializers.CharField(source="asset.title", read_only=True)
    status_display = serializers.CharField(source="get_status_display", read_only=True)

    class Meta:
        model = MaintenanceRecord
        fields = [
            "id",
            "asset",
            "asset_title",
            "title",
            "description",
            "start_date",
            "end_date",
            "cost_amount",
            "currency",
            "status",
            "status_display",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]

    def validate(self, attrs):
        if attrs["end_date"] < attrs["start_date"]:
            raise serializers.ValidationError(
                {"end_date": "End date must be on or after start date."}
            )
        if attrs.get("cost_amount", 0) < 0:
            raise serializers.ValidationError(
                {"cost_amount": "Maintenance cost cannot be negative."}
            )
        return attrs


class BusinessExpenseSerializer(serializers.ModelSerializer):
    asset_title = serializers.CharField(
        source="asset.title", read_only=True, default=""
    )
    category_display = serializers.CharField(
        source="get_category_display", read_only=True
    )

    class Meta:
        model = BusinessExpense
        fields = [
            "id",
            "asset",
            "asset_title",
            "category",
            "category_display",
            "title",
            "amount",
            "currency",
            "expense_date",
            "notes",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]

    def validate_amount(self, value):
        if value <= 0:
            raise serializers.ValidationError("Expense amount must be greater than zero.")
        return value


@extend_schema_view(
    list=extend_schema(summary="List maintenance records", tags=["Owner Management"]),
    create=extend_schema(summary="Record asset maintenance (blocks dates automatically)", tags=["Owner Management"]),
    partial_update=extend_schema(summary="Update maintenance record", tags=["Owner Management"]),
    destroy=extend_schema(summary="Delete maintenance record", tags=["Owner Management"]),
)
class MaintenanceRecordViewSet(viewsets.ModelViewSet):
    serializer_class = MaintenanceRecordSerializer
    permission_classes = [IsAuthenticated]
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]
    filterset_fields = ["asset", "status"]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return MaintenanceRecord.objects.none()
        provider, staff = get_provider_for_user(self.request.user)
        if not provider or (staff and not staff.can_manage_maintenance):
            return MaintenanceRecord.objects.none()
        return MaintenanceRecord.objects.filter(provider=provider).select_related("asset")

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        provider, staff = get_provider_for_user(request.user)
        if not provider or (staff and not staff.can_manage_maintenance):
            return Response(
                {"detail": "You do not have permission to manage maintenance."},
                status=status.HTTP_403_FORBIDDEN,
            )
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        asset = serializer.validated_data["asset"]
        if asset.provider_id != provider.id:
            return Response(
                {"detail": "You can only record maintenance for your own assets."},
                status=status.HTTP_403_FORBIDDEN,
            )
        record = serializer.save(provider=provider, recorded_by=request.user)
        # Automatically block availability during maintenance dates
        AvailabilityBlock.objects.create(
            asset=asset,
            block_type=AvailabilityBlock.BlockType.MAINTENANCE,
            start_date=record.start_date,
            end_date=record.end_date,
            blocked_quantity=asset.total_quantity,
            reason=f"Maintenance: {record.title}",
            created_by=request.user,
        )
        return Response(
            MaintenanceRecordSerializer(record).data, status=status.HTTP_201_CREATED
        )


@extend_schema_view(
    list=extend_schema(summary="List business expenses", tags=["Owner Management"]),
    create=extend_schema(summary="Record a business expense", tags=["Owner Management"]),
    destroy=extend_schema(summary="Delete a business expense", tags=["Owner Management"]),
)
class BusinessExpenseViewSet(viewsets.ModelViewSet):
    serializer_class = BusinessExpenseSerializer
    permission_classes = [IsAuthenticated]
    http_method_names = ["get", "post", "delete", "head", "options"]
    filterset_fields = ["category", "asset"]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return BusinessExpense.objects.none()
        provider, staff = get_provider_for_user(self.request.user)
        if not provider or (staff and not staff.can_record_expenses):
            return BusinessExpense.objects.none()
        return BusinessExpense.objects.filter(provider=provider).select_related("asset")

    def create(self, request, *args, **kwargs):
        provider, staff = get_provider_for_user(request.user)
        if not provider or (staff and not staff.can_record_expenses):
            return Response(
                {"detail": "You do not have permission to record expenses."},
                status=status.HTTP_403_FORBIDDEN,
            )
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        asset = serializer.validated_data.get("asset")
        if asset and asset.provider_id != provider.id:
            return Response(
                {"detail": "Selected asset does not belong to your business."},
                status=status.HTTP_403_FORBIDDEN,
            )
        expense = serializer.save(provider=provider, recorded_by=request.user)
        return Response(
            BusinessExpenseSerializer(expense).data, status=status.HTTP_201_CREATED
        )


class OwnerDashboardSummaryView(APIView):
    """
    Calculates real financial & operational KPIs for the provider's business.
    Refundable security deposits are kept strictly separate from rental income.
    """

    permission_classes = [IsAuthenticated]

    @extend_schema(
        summary="Get real-time owner dashboard business statistics",
        responses={200: dict},
        tags=["Owner Management"],
    )
    def get(self, request):
        provider, staff = get_provider_for_user(request.user)
        if not provider:
            return Response(
                {"detail": "No provider profile linked to this account."},
                status=status.HTTP_404_NOT_FOUND,
            )

        now = timezone.localdate()
        assets_qs = Asset.objects.filter(provider=provider)
        bookings_qs = Booking.objects.filter(provider=provider)

        verified_payments = Payment.objects.filter(
            provider=provider, status=Payment.Status.VERIFIED
        )
        monthly_income = (
            verified_payments.filter(
                verified_at__year=now.year, verified_at__month=now.month
            )
            .aggregate(total=Sum("owner_earnings"))
            .get("total")
            or Decimal("0.00")
        )
        total_rental_income = (
            verified_payments.aggregate(total=Sum("owner_earnings")).get("total")
            or Decimal("0.00")
        )
        held_deposits = (
            SecurityDeposit.objects.filter(
                booking__provider=provider, status=SecurityDeposit.Status.HELD
            )
            .aggregate(total=Sum("held_amount"))
            .get("total")
            or Decimal("0.00")
        )
        total_expenses = (
            BusinessExpense.objects.filter(provider=provider)
            .aggregate(total=Sum("amount"))
            .get("total")
            or Decimal("0.00")
        )
        maintenance_costs = (
            MaintenanceRecord.objects.filter(provider=provider)
            .aggregate(total=Sum("cost_amount"))
            .get("total")
            or Decimal("0.00")
        )
        outstanding_balances = (
            bookings_qs.filter(
                status__in=[
                    Booking.Status.AWAITING_PAYMENT,
                    Booking.Status.PAYMENT_VERIFICATION,
                ]
            )
            .aggregate(total=Sum("rental_subtotal"))
            .get("total")
            or Decimal("0.00")
        )

        # Net profit excludes refundable security deposits!
        estimated_net_profit = total_rental_income - total_expenses - maintenance_costs

        return Response(
            {
                "provider_name": provider.display_name,
                "verification_status": provider.verification_status,
                "is_staff_account": bool(staff),
                "total_assets": assets_qs.count(),
                "approved_listings": assets_qs.filter(status=Asset.Status.APPROVED).count(),
                "pending_listings": assets_qs.filter(
                    status=Asset.Status.PENDING_APPROVAL
                ).count(),
                "current_bookings": bookings_qs.filter(
                    status__in=[
                        Booking.Status.PENDING,
                        Booking.Status.AWAITING_PAYMENT,
                        Booking.Status.CONFIRMED,
                        Booking.Status.ACTIVE,
                    ]
                ).count(),
                "monthly_rental_income": str(monthly_income),
                "total_rental_income": str(total_rental_income),
                "held_deposits": str(held_deposits),
                "total_expenses": str(total_expenses),
                "maintenance_costs": str(maintenance_costs),
                "outstanding_balances": str(outstanding_balances),
                "estimated_net_profit": str(estimated_net_profit),
            }
        )
