from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.permissions import IsAdminOrSuperAdmin
from apps.audit_logs.models import log_activity

from .models import ContactMessage, Notification, notify_admins


class NotificationSerializer(serializers.ModelSerializer):
    category_display = serializers.CharField(
        source="get_category_display", read_only=True
    )

    class Meta:
        model = Notification
        fields = [
            "id",
            "category",
            "category_display",
            "title",
            "message",
            "is_read",
            "created_at",
        ]
        read_only_fields = ["id", "category", "title", "message", "created_at"]


class ClearSelectedSerializer(serializers.Serializer):
    ids = serializers.ListField(
        child=serializers.IntegerField(), allow_empty=False
    )


class ContactMessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ContactMessage
        fields = [
            "id",
            "full_name",
            "email",
            "phone_number",
            "subject",
            "message",
            "is_resolved",
            "created_at",
        ]
        read_only_fields = ["id", "is_resolved", "created_at"]


@extend_schema_view(
    list=extend_schema(summary="List my notifications", tags=["Notifications"]),
    destroy=extend_schema(summary="Clear a single notification", tags=["Notifications"]),
)
class NotificationViewSet(viewsets.ModelViewSet):
    serializer_class = NotificationSerializer
    permission_classes = [IsAuthenticated]
    http_method_names = ["get", "post", "delete", "head", "options"]
    filterset_fields = ["category", "is_read"]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Notification.objects.none()
        return Notification.objects.filter(recipient=self.request.user)

    @extend_schema(
        summary="Mark a single notification as read",
        request=None,
        responses={200: NotificationSerializer},
        tags=["Notifications"],
    )
    @action(detail=True, methods=["post"], url_path="read")
    def mark_read(self, request, pk=None):
        notif = self.get_object()
        notif.is_read = True
        notif.save(update_fields=["is_read"])
        return Response(NotificationSerializer(notif).data)

    @extend_schema(
        summary="Clear multiple selected notifications",
        request=ClearSelectedSerializer,
        responses={200: dict},
        tags=["Notifications"],
    )
    @action(detail=False, methods=["post"], url_path="clear-selected")
    def clear_selected(self, request):
        serializer = ClearSelectedSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        deleted_count, _ = self.get_queryset().filter(
            id__in=serializer.validated_data["ids"]
        ).delete()
        return Response({"deleted": deleted_count})

    @extend_schema(
        summary="Clear all notifications for the current user",
        request=None,
        responses={200: dict},
        tags=["Notifications"],
    )
    @action(detail=False, methods=["post"], url_path="clear-all")
    def clear_all(self, request):
        deleted_count, _ = self.get_queryset().delete()
        return Response({"deleted": deleted_count})


class PublicContactSubmitView(APIView):
    """Public contact form endpoint that notifies administrators and logs activity."""

    permission_classes = [AllowAny]

    @extend_schema(
        summary="Submit a public contact message",
        request=ContactMessageSerializer,
        responses={201: ContactMessageSerializer},
        tags=["Contact"],
    )
    def post(self, request):
        serializer = ContactMessageSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        msg = serializer.save()
        notify_admins(
            category=Notification.Category.CONTACT,
            title=f"New Contact Message: {msg.subject}",
            message=f"From {msg.full_name} ({msg.email}, {msg.phone_number or 'No phone'}): {msg.message}",
        )
        log_activity(
            actor=request.user,
            action="contact_message_received",
            target_type="ContactMessage",
            target_id=msg.id,
            description=f"Contact message received from {msg.full_name}: {msg.subject}",
        )
        return Response(ContactMessageSerializer(msg).data, status=status.HTTP_201_CREATED)


@extend_schema_view(
    list=extend_schema(summary="List contact messages (Admin)", tags=["Contact"]),
    partial_update=extend_schema(summary="Mark contact message resolved (Admin)", tags=["Contact"]),
    destroy=extend_schema(summary="Delete contact message (Admin)", tags=["Contact"]),
)
class AdminContactMessageViewSet(viewsets.ModelViewSet):
    queryset = ContactMessage.objects.all()
    serializer_class = ContactMessageSerializer
    permission_classes = [IsAdminOrSuperAdmin]
    http_method_names = ["get", "patch", "delete", "head", "options"]
    filterset_fields = ["is_resolved"]
    search_fields = ["full_name", "email", "subject", "message"]

    def partial_update(self, request, *args, **kwargs):
        instance = self.get_object()
        is_resolved = request.data.get("is_resolved")
        if isinstance(is_resolved, bool):
            instance.is_resolved = is_resolved
            instance.save(update_fields=["is_resolved"])
            log_activity(
                actor=request.user,
                action="contact_message_updated",
                target_type="ContactMessage",
                target_id=instance.id,
                description=f"Marked contact message #{instance.id} as {'resolved' if is_resolved else 'open'}.",
            )
        return Response(ContactMessageSerializer(instance).data)
