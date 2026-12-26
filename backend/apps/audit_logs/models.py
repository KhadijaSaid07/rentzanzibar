from django.conf import settings
from django.db import models


class ActivityLog(models.Model):
    """Tracks key platform actions for administrator auditing and reporting."""

    actor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="activity_logs",
    )
    action = models.CharField(max_length=80, db_index=True)
    target_type = models.CharField(max_length=80, blank=True)
    target_id = models.CharField(max_length=60, blank=True)
    description = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Activity Log"
        verbose_name_plural = "Activity Logs"

    def __str__(self):
        return f"{self.action} ({self.created_at:%Y-%m-%d %H:%M})"


def log_activity(actor, action, description, target_type="", target_id=""):
    """Helper to record an audit log entry cleanly."""
    return ActivityLog.objects.create(
        actor=actor if (actor and getattr(actor, "is_authenticated", False)) else None,
        action=action,
        target_type=target_type,
        target_id=str(target_id) if target_id else "",
        description=description,
    )
