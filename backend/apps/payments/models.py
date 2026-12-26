from decimal import Decimal

from django.conf import settings
from django.db import models

from apps.bookings.models import Booking
from apps.providers.models import ProviderProfile
from apps.providers.validators import validate_verification_document


class Payment(models.Model):
    """
    Tracks rental payments (manual or online) without ever storing card numbers or PINs.
    Manual payments remain pending verification until an administrator confirms them.
    """

    class Method(models.TextChoices):
        MANUAL_MOBILE = "manual_mobile", "Manual Mobile Money (M-Pesa / TigoPesa / Airtel / HaloPesa)"
        MANUAL_BANK = "manual_bank", "Manual Bank Transfer"
        ONLINE_GATEWAY = "online_gateway", "Verified Online Payment Gateway"

    class Status(models.TextChoices):
        PENDING_VERIFICATION = "pending_verification", "Pending Verification"
        VERIFIED = "verified", "Verified / Paid"
        REJECTED = "rejected", "Rejected"
        REFUNDED = "refunded", "Refunded"

    booking = models.ForeignKey(
        Booking,
        on_delete=models.PROTECT,
        related_name="payments",
    )
    customer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="payments",
    )
    provider = models.ForeignKey(
        ProviderProfile,
        on_delete=models.PROTECT,
        related_name="payments",
    )

    payment_method = models.CharField(
        max_length=25, choices=Method.choices, default=Method.MANUAL_MOBILE
    )
    transaction_reference = models.CharField(max_length=120, unique=True)
    proof_document = models.FileField(
        upload_to="private/payment_proofs/%Y/%m/",
        blank=True,
        null=True,
        validators=[validate_verification_document],
    )

    currency = models.CharField(max_length=3, default="TZS")
    # Separated accounting components (refundable deposit is NEVER rental income)
    rental_amount = models.DecimalField(max_digits=12, decimal_places=2)
    delivery_fee = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    security_deposit_amount = models.DecimalField(
        max_digits=12, decimal_places=2, default=0
    )
    total_paid = models.DecimalField(max_digits=12, decimal_places=2)

    commission_rate = models.DecimalField(
        max_digits=5, decimal_places=2, default=Decimal("10.00")
    )
    commission_amount = models.DecimalField(
        max_digits=12, decimal_places=2, default=0
    )
    owner_earnings = models.DecimalField(max_digits=12, decimal_places=2, default=0)

    status = models.CharField(
        max_length=25,
        choices=Status.choices,
        default=Status.PENDING_VERIFICATION,
        db_index=True,
    )
    verified_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="verified_payments",
    )
    verified_at = models.DateTimeField(null=True, blank=True)
    verification_note = models.TextField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Payment"
        verbose_name_plural = "Payments"

    def __str__(self):
        return f"{self.transaction_reference} ({self.status})"


class SecurityDeposit(models.Model):
    """
    Separately tracked refundable security deposit.
    Never counted as rental income or owner profit.
    """

    class Status(models.TextChoices):
        HELD = "held", "Held"
        PARTIALLY_REFUNDED = "partially_refunded", "Partially Refunded"
        REFUNDED = "refunded", "Refunded in Full"
        FORFEITED = "forfeited", "Forfeited (Verified Damage / Late Fee)"

    booking = models.OneToOneField(
        Booking,
        on_delete=models.PROTECT,
        related_name="deposit_record",
    )
    payment = models.ForeignKey(
        Payment,
        on_delete=models.PROTECT,
        related_name="deposits",
    )
    currency = models.CharField(max_length=3, default="TZS")
    held_amount = models.DecimalField(max_digits=12, decimal_places=2)
    deducted_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    refunded_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    status = models.CharField(
        max_length=25, choices=Status.choices, default=Status.HELD, db_index=True
    )
    notes = models.TextField(blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-updated_at"]

    def __str__(self):
        return f"Deposit for {self.booking.booking_reference} ({self.status})"


class Refund(models.Model):
    """Tracks deposit refunds or booking cancellation refunds."""

    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        PROCESSED = "processed", "Processed"
        REJECTED = "rejected", "Rejected"

    booking = models.ForeignKey(
        Booking,
        on_delete=models.PROTECT,
        related_name="refunds",
    )
    payment = models.ForeignKey(
        Payment,
        on_delete=models.PROTECT,
        related_name="refunds",
    )
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    currency = models.CharField(max_length=3, default="TZS")
    reason = models.TextField()
    status = models.CharField(
        max_length=20, choices=Status.choices, default=Status.PENDING
    )
    processed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="processed_refunds",
    )
    processed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
