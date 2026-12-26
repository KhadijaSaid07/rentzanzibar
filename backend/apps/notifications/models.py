from django.conf import settings
from django.db import models

from apps.accounts.models import User


class Notification(models.Model):
    """In-app notification delivered to users and administrators."""

    class Category(models.TextChoices):
        CONTACT = "contact", "Contact Message"
        PROVIDER = "provider", "Provider Verification"
        LISTING = "listing", "Listing Approval"
        BOOKING = "booking", "Booking Update"
        SYSTEM = "system", "System Notice"

    recipient = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="notifications",
    )
    category = models.CharField(
        max_length=25,
        choices=Category.choices,
        default=Category.SYSTEM,
        db_index=True,
    )
    title = models.CharField(max_length=180)
    message = models.TextField()
    is_read = models.BooleanField(default=False, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Notification"
        verbose_name_plural = "Notifications"

    def __str__(self):
        return f"{self.title} -> {self.recipient.email}"


class ContactMessage(models.Model):
    """Messages submitted from the public Contact Us page."""

    full_name = models.CharField(max_length=140)
    email = models.EmailField()
    phone_number = models.CharField(max_length=30, blank=True)
    subject = models.CharField(max_length=200)
    message = models.TextField()
    is_resolved = models.BooleanField(default=False, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Contact Message"
        verbose_name_plural = "Contact Messages"

    def __str__(self):
        return f"{self.subject} ({self.full_name})"


def notify_user(recipient, category, title, message):
    if not recipient:
        return None
    return Notification.objects.create(
        recipient=recipient,
        category=category,
        title=title,
        message=message,
    )


def notify_admins(category, title, message):
    admins = User.objects.filter(
        role__in=[User.Role.ADMIN, User.Role.SUPER_ADMIN],
        is_active=True,
    )
    notifications = [
        Notification(
            recipient=admin,
            category=category,
            title=title,
            message=message,
        )
        for admin in admins
    ]
    if notifications:
        Notification.objects.bulk_create(notifications)
