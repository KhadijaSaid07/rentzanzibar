from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import serializers, status, viewsets
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from apps.accounts.permissions import IsAdminOrSuperAdmin
from apps.audit_logs.models import log_activity
from apps.bookings.models import Booking
from apps.notifications.models import Notification, notify_admins, notify_user

from .models import Complaint, Review


class ReviewSerializer(serializers.ModelSerializer):
    customer_name = serializers.CharField(source="customer.full_name", read_only=True)
    asset_title = serializers.CharField(source="asset.title", read_only=True)

    class Meta:
        model = Review
        fields = [
            "id",
            "booking",
            "asset",
            "asset_title",
            "customer_name",
            "rating",
            "comment",
            "is_visible",
            "created_at",
        ]
        read_only_fields = ["id", "asset", "is_visible", "created_at"]

    def validate_booking(self, booking):
        user = self.context["request"].user
        if booking.customer_id != user.id:
            raise serializers.ValidationError("You can only review your own completed booking.")
        if booking.status != Booking.Status.COMPLETED:
            raise serializers.ValidationError("Reviews can only be submitted after rental completion.")
        if hasattr(booking, "review"):
            raise serializers.ValidationError("This booking has already been reviewed.")
        return booking

    def create(self, validated_data):
        booking = validated_data["booking"]
        return Review.objects.create(
            asset=booking.asset,
            customer=self.context["request"].user,
            **validated_data,
        )


class ComplaintSerializer(serializers.ModelSerializer):
    submitted_by_email = serializers.EmailField(source="submitted_by.email", read_only=True)
    booking_reference = serializers.CharField(
        source="booking.booking_reference", read_only=True, default=""
    )

    class Meta:
        model = Complaint
        fields = [
            "id",
            "submitted_by",
            "submitted_by_email",
            "booking",
            "booking_reference",
            "subject",
            "description",
            "status",
            "admin_resolution_note",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "submitted_by", "created_at", "updated_at"]


@extend_schema_view(
    list=extend_schema(summary="List public verified reviews", tags=["Reviews & Complaints"]),
    create=extend_schema(summary="Submit review for a completed booking", tags=["Reviews & Complaints"]),
)
class ReviewViewSet(viewsets.ModelViewSet):
    serializer_class = ReviewSerializer
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]
    filterset_fields = ["asset", "rating", "is_visible"]

    def get_permissions(self):
        if self.action in ("list", "retrieve"):
            return [AllowAny()]
        if self.action in ("partial_update", "destroy"):
            return [IsAdminOrSuperAdmin()]
        return [IsAuthenticated()]

    def get_queryset(self):
        qs = Review.objects.select_related("asset", "customer")
        if self.request.user.is_authenticated and self.request.user.is_platform_admin:
            return qs
        return qs.filter(is_visible=True)


@extend_schema_view(
    list=extend_schema(summary="List complaints (own or all for Admin)", tags=["Reviews & Complaints"]),
    create=extend_schema(summary="Submit a complaint", tags=["Reviews & Complaints"]),
    partial_update=extend_schema(summary="Update/resolve complaint (Admin)", tags=["Reviews & Complaints"]),
)
class ComplaintViewSet(viewsets.ModelViewSet):
    serializer_class = ComplaintSerializer
    permission_classes = [IsAuthenticated]
    http_method_names = ["get", "post", "patch", "head", "options"]
    filterset_fields = ["status"]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Complaint.objects.none()
        qs = Complaint.objects.select_related("submitted_by", "booking")
        if self.request.user.is_platform_admin:
            return qs
        return qs.filter(submitted_by=self.request.user)

    def perform_create(self, serializer):
        complaint = serializer.save(submitted_by=self.request.user)
        notify_admins(
            category=Notification.Category.SYSTEM,
            title=f"New Complaint: {complaint.subject}",
            message=f"Submitted by {self.request.user.email}: {complaint.description}",
        )
        log_activity(
            actor=self.request.user,
            action="complaint_submitted",
            target_type="Complaint",
            target_id=complaint.id,
            description=f"Submitted complaint '{complaint.subject}'.",
        )

    def partial_update(self, request, *args, **kwargs):
        if not request.user.is_platform_admin:
            return Response(status=status.HTTP_403_FORBIDDEN)
        instance = self.get_object()
        new_status = request.data.get("status", instance.status)
        note = request.data.get("admin_resolution_note", instance.admin_resolution_note)
        instance.status = new_status
        instance.admin_resolution_note = note
        instance.resolved_by = request.user
        instance.save()
        notify_user(
            recipient=instance.submitted_by,
            category=Notification.Category.SYSTEM,
            title=f"Complaint Update: {instance.subject}",
            message=f"Status is now {new_status.replace('_', ' ')}. {note}".strip(),
        )
        log_activity(
            actor=request.user,
            action="complaint_updated",
            target_type="Complaint",
            target_id=instance.id,
            description=f"Updated complaint #{instance.id} to {new_status}.",
        )
        return Response(ComplaintSerializer(instance).data)
