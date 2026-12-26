from decimal import Decimal
import math

from django.db.models import Sum

from apps.listings.models import Asset

from .models import AvailabilityBlock, Booking


def get_available_quantity(asset, start_date, end_date, exclude_booking_id=None):
    """
    Calculate remaining available quantity for an asset over [start_date, end_date].
    Counts only confirmed/active/return_pending/overdue bookings and active blocks
    (pending requests do not permanently reserve dates).
    """
    overlapping_bookings = Booking.objects.filter(
        asset=asset,
        status__in=Booking.RESERVING_STATUSES,
        start_date__lte=end_date,
        end_date__gte=start_date,
    )
    if exclude_booking_id:
        overlapping_bookings = overlapping_bookings.exclude(id=exclude_booking_id)

    reserved_qty = (
        overlapping_bookings.aggregate(total=Sum("quantity")).get("total") or 0
    )

    blocked_qty = (
        AvailabilityBlock.objects.filter(
            asset=asset,
            start_date__lte=end_date,
            end_date__gte=start_date,
        )
        .aggregate(total=Sum("blocked_quantity"))
        .get("total")
        or 0
    )

    available = asset.total_quantity - reserved_qty - blocked_qty
    return max(0, available)


def calculate_booking_pricing(asset, start_date, end_date, quantity, delivery_requested=False):
    """Compute rental duration, subtotal, deposit, delivery, and total server-side."""
    rental_days = (end_date - start_date).days + 1
    if rental_days < 1:
        rental_days = 1

    if asset.pricing_period == Asset.PricingPeriod.WEEKLY:
        billing_units = max(1, math.ceil(rental_days / 7))
    elif asset.pricing_period == Asset.PricingPeriod.MONTHLY:
        billing_units = max(1, math.ceil(rental_days / 30))
    else:
        billing_units = rental_days

    unit_price = Decimal(asset.price_amount)
    rental_subtotal = unit_price * Decimal(billing_units) * Decimal(quantity)
    delivery_fee = (
        Decimal(asset.delivery_fee)
        if (delivery_requested and asset.delivery_available)
        else Decimal("0.00")
    )
    security_deposit = Decimal(asset.security_deposit) * Decimal(quantity)
    total_amount = rental_subtotal + delivery_fee + security_deposit

    return {
        "rental_days": rental_days,
        "unit_price": unit_price,
        "rental_subtotal": rental_subtotal,
        "delivery_fee": delivery_fee,
        "security_deposit": security_deposit,
        "total_amount": total_amount,
        "currency": asset.currency,
    }
