from django.db import models
from django.utils.text import slugify


class RentalCategory(models.Model):
    """
    Main rental category (e.g. Properties and Spaces, Vehicles,
    Construction Equipment and Tools, Events and Entertainment, Other Rentable Assets).
    """

    name = models.CharField(max_length=120, unique=True)
    slug = models.SlugField(max_length=140, unique=True, blank=True)
    description = models.TextField(blank=True)
    icon_name = models.CharField(
        max_length=60,
        blank=True,
        help_text="Lucide icon name used by the frontend (e.g. Building2, Car).",
    )
    display_order = models.PositiveSmallIntegerField(default=0)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["display_order", "name"]
        verbose_name = "Rental Category"
        verbose_name_plural = "Rental Categories"

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class AssetType(models.Model):
    """
    Sub-type within a rental category (e.g. House, Car, Generator, Chairs).
    Defines whether items are tracked individually or by quantity, plus the
    expected specification keys for that type.
    """

    class TrackingMode(models.TextChoices):
        INDIVIDUAL = "individual", "Individual Asset"
        QUANTITY = "quantity", "Quantity-Based Asset"

    category = models.ForeignKey(
        RentalCategory,
        on_delete=models.PROTECT,
        related_name="asset_types",
    )
    name = models.CharField(max_length=120)
    slug = models.SlugField(max_length=140, blank=True)
    description = models.TextField(blank=True)
    tracking_mode = models.CharField(
        max_length=20,
        choices=TrackingMode.choices,
        default=TrackingMode.INDIVIDUAL,
    )
    specification_fields = models.JSONField(
        default=list,
        blank=True,
        help_text="List of recommended specification keys for this asset type.",
    )
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["category__display_order", "name"]
        verbose_name = "Asset Type"
        verbose_name_plural = "Asset Types"
        constraints = [
            models.UniqueConstraint(
                fields=["category", "name"],
                name="unique_asset_type_per_category",
            )
        ]

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.name} ({self.category.name})"
