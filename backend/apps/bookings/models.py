import uuid

from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models
from django.utils import timezone

from apps.listings.models import Asset
from apps.providers.models import ProviderProfile


class AvailabilityBlock(models.Model):
    """
    Date ranges blocked by the owner (manual unavailability) or scheduled maintenance.
    Blocked quantities reduce available inventory for overlapping dates.
    """

    class BlockType(models.TextChoices):
        MANUAL_BLOCK = "manual_block", "Owner Manual Block"
        MAINTENANCE = "maintenance", "Maintenance Period"

    asset = models.ForeignKey(
        Asset,
        on_delete=models.CASCADE,
        related_name="availability_blocks",
    )
    block_type = models.CharField(
        max_length=20,
        choices=BlockType.choices,
        default=BlockType.MANUAL_BLOCK,
    )
    start_date = models.DateField(db_index=True)
    end_date = models.DateField(db_index=True)
    blocked_quantity = models.PositiveIntegerField(default=1)
    reason = models.CharField(max_length=255, blank=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="created_availability_blocks",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["start_date"]
        verbose_name = "Availability Block"
        verbose_name_plural = "Availability Blocks"

    def clean(self):
        if self.end_date < self.start_date:
            raise ValidationError("End date must be on or after start date.")
        if self.blocked_quantity < 1:
            raise ValidationError("Blocked quantity must be at least 1.")

    def __str__(self):
        return f"{self.asset.title} ({self.start_date} to {self.end_date})"


class Booking(models.Model):
    """
    Unified rental booking supporting both individual and quantity-based assets.
    Pending requests do not permanently block dates; confirmed/active bookings do.
    """

    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        APPROVED = "approved", "Approved"
        REJECTED = "rejected", "Rejected"
        AWAITING_PAYMENT = "awaiting_payment", "Awaiting Payment"
        PAYMENT_VERIFICATION = "payment_verification", "Payment Verification"
        CONFIRMED = "confirmed", "Confirmed"
        ACTIVE = "active", "Active"
        RETURN_PENDING = "return_pending", "Return Pending"
        OVERDUE = "overdue", "Overdue"
        COMPLETED = "completed", "Completed"
        CANCELLED = "cancelled", "Cancelled"
        DISPUTED = "disputed", "Disputed"

    RESERVING_STATUSES = (
        Status.CONFIRMED,
        Status.ACTIVE,
        Status.RETURN_PENDING,
        Status.OVERDUE,
    )

    booking_reference = models.CharField(max_length=30, unique=True, blank=True)
    asset = models.ForeignKey(
        Asset,
        on_delete=models.PROTECT,
        related_name="bookings",
    )
    provider = models.ForeignKey(
        ProviderProfile,
        on_delete=models.PROTECT,
        related_name="bookings",
    )
    customer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="bookings",
    )

    start_date = models.DateField(db_index=True)
    end_date = models.DateField(db_index=True)
    quantity = models.PositiveIntegerField(default=1)

    # Server-calculated pricing snapshot (never trusted from client input)
    currency = models.CharField(max_length=3, default="TZS")
    unit_price = models.DecimalField(max_digits=12, decimal_places=2)
    rental_days = models.PositiveIntegerField(default=1)
    rental_subtotal = models.DecimalField(max_digits=12, decimal_places=2)
    delivery_requested = models.BooleanField(default=False)
    delivery_fee = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    security_deposit = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    late_return_fee = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    cancellation_fee = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    total_amount = models.DecimalField(max_digits=12, decimal_places=2)

    status = models.CharField(
        max_length=25,
        choices=Status.choices,
        default=Status.PENDING,
        db_index=True,
    )
    customer_notes = models.TextField(blank=True)
    provider_notes = models.TextField(blank=True)
    cancellation_reason = models.TextField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Booking"
        verbose_name_plural = "Bookings"
        indexes = [
            models.Index(fields=["asset", "status", "start_date", "end_date"]),
        ]

    def save(self, *args, **kwargs):
        if not self.booking_reference:
            stamp = timezone.now().strftime("%Y%m%d")
            self.booking_reference = f"RZ-{stamp}-{uuid.uuid4().hex[:6].upper()}"
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.booking_reference} - {self.asset.title} ({self.status})"


class BookingStatusHistory(models.Model):
    """Immutable audit log of every status transition on a booking."""

    booking = models.ForeignKey(
        Booking,
        on_delete=models.CASCADE,
        related_name="status_history",
    )
    from_status = models.CharField(max_length=25, blank=True)
    to_status = models.CharField(max_length=25)
    changed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="booking_status_changes",
    )
    note = models.TextField(blank=True)
    changed_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-changed_at"]
        verbose_name = "Booking Status History"
        verbose_name_plural = "Booking Status Histories"

    def __str__(self):
        return f"{self.booking.booking_reference}: {self.from_status} -> {self.to_status}"
