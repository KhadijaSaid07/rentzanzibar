from django.conf import settings
from django.db import models

from apps.listings.models import Asset
from apps.providers.models import ProviderProfile


class MaintenanceRecord(models.Model):
    """Tracks asset repairs and scheduled maintenance (also blocks availability)."""

    class Status(models.TextChoices):
        SCHEDULED = "scheduled", "Scheduled"
        IN_PROGRESS = "in_progress", "In Progress"
        COMPLETED = "completed", "Completed"

    provider = models.ForeignKey(
        ProviderProfile,
        on_delete=models.CASCADE,
        related_name="maintenance_records",
    )
    asset = models.ForeignKey(
        Asset,
        on_delete=models.CASCADE,
        related_name="maintenance_records",
    )
    title = models.CharField(max_length=180)
    description = models.TextField(blank=True)
    start_date = models.DateField()
    end_date = models.DateField()
    cost_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    currency = models.CharField(max_length=3, default="TZS")
    status = models.CharField(
        max_length=20, choices=Status.choices, default=Status.SCHEDULED
    )
    recorded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="recorded_maintenance",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-start_date", "-created_at"]

    def __str__(self):
        return f"{self.title} ({self.asset.title})"


class BusinessExpense(models.Model):
    """Tracks operational expenses for a provider's rental business."""

    class Category(models.TextChoices):
        FUEL = "fuel", "Fuel & Transport"
        REPAIRS = "repairs", "Repairs & Parts"
        INSURANCE = "insurance", "Insurance & Licensing"
        UTILITIES = "utilities", "Utilities (Electricity / Water)"
        STAFF_WAGES = "staff_wages", "Staff Wages"
        CLEANING = "cleaning", "Cleaning & Upkeep"
        MARKETING = "marketing", "Marketing"
        OTHER = "other", "Other Operational Expense"

    provider = models.ForeignKey(
        ProviderProfile,
        on_delete=models.CASCADE,
        related_name="expenses",
    )
    asset = models.ForeignKey(
        Asset,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="expenses",
    )
    category = models.CharField(
        max_length=25, choices=Category.choices, default=Category.OTHER
    )
    title = models.CharField(max_length=180)
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    currency = models.CharField(max_length=3, default="TZS")
    expense_date = models.DateField()
    notes = models.TextField(blank=True)
    recorded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="recorded_expenses",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-expense_date", "-created_at"]

    def __str__(self):
        return f"{self.title} ({self.amount} {self.currency})"
