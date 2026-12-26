from django.contrib import admin

from .models import ProviderProfile, VerificationDocument, VerificationRequest


class VerificationDocumentInline(admin.TabularInline):
    model = VerificationDocument
    extra = 0
    readonly_fields = ("uploaded_at",)


class VerificationRequestInline(admin.TabularInline):
    model = VerificationRequest
    extra = 0
    readonly_fields = ("submitted_at", "reviewed_by", "reviewed_at")


@admin.register(ProviderProfile)
class ProviderProfileAdmin(admin.ModelAdmin):
    list_display = (
        "display_name",
        "provider_type",
        "user",
        "island",
        "region",
        "verification_status",
        "verified_at",
    )
    list_filter = ("provider_type", "verification_status", "island", "region")
    search_fields = ("display_name", "business_name", "user__email", "contact_phone")
    inlines = [VerificationRequestInline, VerificationDocumentInline]


@admin.register(VerificationRequest)
class VerificationRequestAdmin(admin.ModelAdmin):
    list_display = ("id", "provider", "status", "submitted_at", "reviewed_by", "reviewed_at")
    list_filter = ("status",)
    search_fields = ("provider__display_name", "provider__user__email")
    readonly_fields = ("submitted_at",)
