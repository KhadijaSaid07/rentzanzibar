from django.conf import settings
from django.db import models

from apps.providers.models import ProviderProfile


class BusinessStaff(models.Model):
    """
    Staff member belonging to a specific Rental Provider's business.
    Permissions are strictly scoped to the owning provider's records.
    """

    provider = models.ForeignKey(
        ProviderProfile,
        on_delete=models.CASCADE,
        related_name="staff_members",
    )
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="staff_membership",
    )
    job_title = models.CharField(max_length=100, blank=True)

    # Granular owner-controlled permissions
    can_view_assets = models.BooleanField(default=True)
    can_add_assets = models.BooleanField(default=False)
    can_update_assets = models.BooleanField(default=False)
    can_manage_bookings = models.BooleanField(default=False)
    can_view_customers = models.BooleanField(default=False)
    can_record_expenses = models.BooleanField(default=False)
    can_view_payments = models.BooleanField(default=False)
    can_manage_maintenance = models.BooleanField(default=False)

    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Business Staff"
        verbose_name_plural = "Business Staff"

    def __str__(self):
        return f"{self.user.email} ({self.provider.display_name})"


def get_provider_for_user(user):
    """
    Resolve the ProviderProfile for either an approved provider owner or an
    active staff member, plus the staff permission object if applicable.
    """
    if not (user and user.is_authenticated):
        return None, None
    owned = ProviderProfile.objects.filter(user=user).first()
    if owned:
        return owned, None
    membership = (
        BusinessStaff.objects.select_related("provider")
        .filter(user=user, is_active=True)
        .first()
    )
    if membership:
        return membership.provider, membership
    return None, None
