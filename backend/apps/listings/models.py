import uuid

from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models
from django.utils.text import slugify

from apps.categories.models import AssetType, RentalCategory
from apps.locations.models import District, Island, Region, Shehia
from apps.providers.models import ProviderProfile

from .validators import validate_listing_image


class Asset(models.Model):
    """
    Core rentable asset/listing across all 5 RentZanzibar categories.
    Supports both individual assets (e.g. a car or house) and quantity-based
    assets (e.g. 100 event chairs).
    """

    class PricingPeriod(models.TextChoices):
        HOURLY = "hourly", "Per Hour"
        DAILY = "daily", "Per Day"
        WEEKLY = "weekly", "Per Week"
        MONTHLY = "monthly", "Per Month"

    class Currency(models.TextChoices):
        TZS = "TZS", "Tanzanian Shilling (TZS)"
        USD = "USD", "US Dollar (USD)"

    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        PENDING_APPROVAL = "pending_approval", "Pending Approval"
        APPROVED = "approved", "Approved"
        REJECTED = "rejected", "Rejected"
        SUSPENDED = "suspended", "Suspended"
        ARCHIVED = "archived", "Archived"

    provider = models.ForeignKey(
        ProviderProfile,
        on_delete=models.PROTECT,
        related_name="assets",
    )
    category = models.ForeignKey(
        RentalCategory,
        on_delete=models.PROTECT,
        related_name="assets",
    )
    asset_type = models.ForeignKey(
        AssetType,
        on_delete=models.PROTECT,
        related_name="assets",
    )

    title = models.CharField(max_length=200)
    slug = models.SlugField(max_length=240, unique=True, blank=True)
    description = models.TextField()

    # General Zanzibar location (visible publicly)
    island = models.ForeignKey(
        Island,
        on_delete=models.PROTECT,
        related_name="assets",
    )
    region = models.ForeignKey(
        Region,
        on_delete=models.PROTECT,
        related_name="assets",
    )
    district = models.ForeignKey(
        District,
        on_delete=models.PROTECT,
        related_name="assets",
    )
    shehia = models.ForeignKey(
        Shehia,
        on_delete=models.PROTECT,
        related_name="assets",
        null=True,
        blank=True,
    )
    # Kept private until a booking is confirmed
    exact_address = models.CharField(max_length=255, blank=True)

    # Pricing & terms
    price_amount = models.DecimalField(max_digits=12, decimal_places=2)
    currency = models.CharField(
        max_length=3,
        choices=Currency.choices,
        default=Currency.TZS,
    )
    pricing_period = models.CharField(
        max_length=20,
        choices=PricingPeriod.choices,
        default=PricingPeriod.DAILY,
        db_index=True,
    )
    minimum_rental_duration = models.PositiveIntegerField(default=1)
    security_deposit = models.DecimalField(
        max_digits=12, decimal_places=2, default=0
    )
    delivery_available = models.BooleanField(default=False)
    delivery_fee = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    rental_conditions = models.TextField(blank=True)

    # Quantity tracking
    total_quantity = models.PositiveIntegerField(default=1)
    available_quantity = models.PositiveIntegerField(default=1)

    # Category-specific key-value specifications
    specifications = models.JSONField(default=dict, blank=True)

    # Person responsible for managing/handing over this specific asset
    responsible_staff = models.ForeignKey(
        "staff.BusinessStaff",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="assigned_assets",
    )
    responsible_person_name = models.CharField(
        max_length=150,
        blank=True,
        help_text="Name of the caretaker, manager, or owner responsible for this asset.",
    )

    # Approval & moderation
    status = models.CharField(
        max_length=25,
        choices=Status.choices,
        default=Status.DRAFT,
        db_index=True,
    )
    is_featured = models.BooleanField(default=False, db_index=True)
    is_demo = models.BooleanField(default=False)
    approved_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="approved_assets",
    )
    approved_at = models.DateTimeField(null=True, blank=True)
    rejection_reason = models.TextField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-is_featured", "-created_at"]
        verbose_name = "Rental Asset"
        verbose_name_plural = "Rental Assets"
        indexes = [
            models.Index(fields=["status", "category"]),
            models.Index(fields=["status", "island", "region"]),
        ]

    def clean(self):
        if self.asset_type_id and self.category_id and self.asset_type.category_id != self.category_id:
            raise ValidationError(
                {"asset_type": "Selected asset type does not belong to the chosen category."}
            )
        if self.region_id and self.island_id and self.region.island_id != self.island_id:
            raise ValidationError(
                {"region": "Selected region does not belong to the chosen island."}
            )
        if self.district_id and self.region_id and self.district.region_id != self.region_id:
            raise ValidationError(
                {"district": "Selected district does not belong to the chosen region."}
            )
        if self.shehia_id and self.district_id and self.shehia.district_id != self.district_id:
            raise ValidationError(
                {"shehia": "Selected shehia does not belong to the chosen district."}
            )
        if self.available_quantity > self.total_quantity:
            raise ValidationError(
                {"available_quantity": "Available quantity cannot exceed total quantity."}
            )

    def save(self, *args, **kwargs):
        if not self.slug:
            base_slug = slugify(self.title)[:180] or "rental-asset"
            short_id = uuid.uuid4().hex[:6]
            self.slug = f"{base_slug}-{short_id}"
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.title} ({self.get_status_display()})"


class AssetImage(models.Model):
    asset = models.ForeignKey(
        Asset,
        on_delete=models.CASCADE,
        related_name="images",
    )
    image = models.ImageField(
        upload_to="listings/images/%Y/%m/",
        validators=[validate_listing_image],
    )
    caption = models.CharField(max_length=200, blank=True)
    is_primary = models.BooleanField(default=False)
    display_order = models.PositiveSmallIntegerField(default=0)
    uploaded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-is_primary", "display_order", "uploaded_at"]
        verbose_name = "Asset Image"
        verbose_name_plural = "Asset Images"

    def __str__(self):
        return f"Image for {self.asset.title}"


class AssetFeature(models.Model):
    asset = models.ForeignKey(
        Asset,
        on_delete=models.CASCADE,
        related_name="features",
    )
    name = models.CharField(max_length=120)

    class Meta:
        ordering = ["name"]
        constraints = [
            models.UniqueConstraint(
                fields=["asset", "name"],
                name="unique_feature_per_asset",
            )
        ]

    def __str__(self):
        return f"{self.name} ({self.asset.title})"


class Favourite(models.Model):
    """Customer's saved favourite rental listings."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="favourites",
    )
    asset = models.ForeignKey(
        Asset,
        on_delete=models.CASCADE,
        related_name="favourited_by",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["user", "asset"],
                name="unique_favourite_per_user_asset",
            )
        ]

    def __str__(self):
        return f"{self.user.email} -> {self.asset.title}"
