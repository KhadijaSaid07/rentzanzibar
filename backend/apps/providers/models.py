from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models

from apps.locations.models import District, Island, Region, Shehia

from .validators import validate_verification_document


class ProviderProfile(models.Model):
    """
    Represents an Individual or Business Rental Provider on RentZanzibar.
    Providers must be approved by an Administrator before publishing listings.
    """

    class ProviderType(models.TextChoices):
        INDIVIDUAL = "individual", "Individual Provider"
        BUSINESS = "business", "Business Provider"

    class VerificationStatus(models.TextChoices):
        PENDING = "pending", "Pending"
        CORRECTION_REQUIRED = "correction_required", "Correction Required"
        APPROVED = "approved", "Approved"
        REJECTED = "rejected", "Rejected"
        SUSPENDED = "suspended", "Suspended"

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="provider_profile",
    )
    provider_type = models.CharField(
        max_length=20,
        choices=ProviderType.choices,
    )
    display_name = models.CharField(max_length=150)
    business_name = models.CharField(max_length=180, blank=True)
    business_registration_number = models.CharField(max_length=100, blank=True)
    contact_phone = models.CharField(max_length=20)
    contact_email = models.EmailField()
    description = models.TextField(blank=True)

    # General Zanzibar location (publicly visible)
    island = models.ForeignKey(
        Island,
        on_delete=models.PROTECT,
        related_name="providers",
    )
    region = models.ForeignKey(
        Region,
        on_delete=models.PROTECT,
        related_name="providers",
    )
    district = models.ForeignKey(
        District,
        on_delete=models.PROTECT,
        related_name="providers",
    )
    shehia = models.ForeignKey(
        Shehia,
        on_delete=models.PROTECT,
        related_name="providers",
        null=True,
        blank=True,
    )

    # Exact street address is kept private (never returned in public marketplace APIs)
    street_address = models.CharField(max_length=255, blank=True)

    verification_status = models.CharField(
        max_length=25,
        choices=VerificationStatus.choices,
        default=VerificationStatus.PENDING,
        db_index=True,
    )
    verified_at = models.DateTimeField(null=True, blank=True)
    verified_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="verified_providers",
    )
    suspension_reason = models.TextField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Provider Profile"
        verbose_name_plural = "Provider Profiles"

    def clean(self):
        if self.provider_type == self.ProviderType.BUSINESS and not self.business_name.strip():
            raise ValidationError(
                {"business_name": "Business name is required for business providers."}
            )
        if self.region_id and self.island_id and self.region.island_id != self.island_id:
            raise ValidationError(
                {"region": "Selected region does not belong to the selected island."}
            )
        if self.district_id and self.region_id and self.district.region_id != self.region_id:
            raise ValidationError(
                {"district": "Selected district does not belong to the selected region."}
            )
        if self.shehia_id and self.district_id and self.shehia.district_id != self.district_id:
            raise ValidationError(
                {"shehia": "Selected shehia does not belong to the selected district."}
            )

    @property
    def is_approved(self):
        return self.verification_status == self.VerificationStatus.APPROVED

    def __str__(self):
        return f"{self.display_name} ({self.get_verification_status_display()})"


class VerificationRequest(models.Model):
    """Audit trail of provider verification submissions and administrator decisions."""

    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        APPROVED = "approved", "Approved"
        REJECTED = "rejected", "Rejected"
        CORRECTION_REQUIRED = "correction_required", "Correction Required"

    provider = models.ForeignKey(
        ProviderProfile,
        on_delete=models.CASCADE,
        related_name="verification_requests",
    )
    status = models.CharField(
        max_length=25,
        choices=Status.choices,
        default=Status.PENDING,
        db_index=True,
    )
    submission_notes = models.TextField(blank=True)
    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="reviewed_provider_verifications",
    )
    reviewed_at = models.DateTimeField(null=True, blank=True)
    decision_reason = models.TextField(blank=True)
    submitted_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-submitted_at"]
        verbose_name = "Verification Request"
        verbose_name_plural = "Verification Requests"

    def __str__(self):
        return f"Verification #{self.id} - {self.provider.display_name} ({self.status})"


class VerificationDocument(models.Model):
    """
    Private identity or business registration document submitted by a provider.
    Accessible only to the owning provider and platform administrators.
    """

    class DocumentType(models.TextChoices):
        NATIONAL_ID = "national_id", "National ID (NIDA)"
        ZANZIBAR_ID = "zanzibar_id", "Zanzibar Resident ID (ZanID)"
        PASSPORT = "passport", "Passport"
        BUSINESS_LICENSE = "business_license", "Business License"
        TIN_CERTIFICATE = "tin_certificate", "TIN / Tax Certificate"
        OTHER = "other", "Other Supporting Document"

    provider = models.ForeignKey(
        ProviderProfile,
        on_delete=models.CASCADE,
        related_name="verification_documents",
    )
    verification_request = models.ForeignKey(
        VerificationRequest,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="documents",
    )
    document_type = models.CharField(max_length=30, choices=DocumentType.choices)
    document_number = models.CharField(max_length=100, blank=True)
    file = models.FileField(
        upload_to="private/provider_documents/%Y/%m/",
        validators=[validate_verification_document],
    )
    uploaded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-uploaded_at"]
        verbose_name = "Verification Document"
        verbose_name_plural = "Verification Documents"

    def __str__(self):
        return f"{self.get_document_type_display()} - {self.provider.display_name}"
