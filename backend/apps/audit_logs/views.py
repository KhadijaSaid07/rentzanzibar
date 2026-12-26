from datetime import date, timedelta

from django.utils import timezone
from drf_spectacular.utils import OpenApiParameter, extend_schema, extend_schema_view
from rest_framework import serializers, viewsets

from apps.accounts.permissions import IsAdminOrSuperAdmin

from .models import ActivityLog


class ActivityLogSerializer(serializers.ModelSerializer):
    actor_email = serializers.EmailField(
        source="actor.email", read_only=True, default="System / Visitor"
    )
    actor_name = serializers.CharField(
        source="actor.full_name", read_only=True, default="System / Visitor"
    )

    class Meta:
        model = ActivityLog
        fields = [
            "id",
            "actor",
            "actor_email",
            "actor_name",
            "action",
            "target_type",
            "target_id",
            "description",
            "created_at",
        ]


@extend_schema_view(
    list=extend_schema(
        summary="List activity logs with day/week/month/year/custom date filters",
        parameters=[
            OpenApiParameter(name="period", required=False, type=str),
            OpenApiParameter(name="start_date", required=False, type=str),
            OpenApiParameter(name="end_date", required=False, type=str),
        ],
        tags=["Audit Logs"],
    ),
    retrieve=extend_schema(summary="Get single activity log", tags=["Audit Logs"]),
)
class ActivityLogViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = ActivityLogSerializer
    permission_classes = [IsAdminOrSuperAdmin]
    filterset_fields = ["action", "target_type"]
    search_fields = ["description", "action", "actor__email"]

    def get_queryset(self):
        qs = ActivityLog.objects.select_related("actor").all()
        period = (self.request.query_params.get("period") or "").lower()
        start_raw = self.request.query_params.get("start_date")
        end_raw = self.request.query_params.get("end_date")
        today = timezone.localdate()

        if period == "day":
            qs = qs.filter(created_at__date=today)
        elif period == "week":
            qs = qs.filter(created_at__date__gte=today - timedelta(days=7))
        elif period == "month":
            qs = qs.filter(created_at__date__gte=today - timedelta(days=30))
        elif period == "year":
            qs = qs.filter(created_at__date__gte=today - timedelta(days=365))
        elif period == "custom" or start_raw or end_raw:
            try:
                if start_raw:
                    qs = qs.filter(created_at__date__gte=date.fromisoformat(start_raw))
                if end_raw:
                    qs = qs.filter(created_at__date__lte=date.fromisoformat(end_raw))
            except ValueError:
                pass
        return qs
