from django.db import transaction
from django.utils import timezone
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import parsers, status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import User
from apps.accounts.permissions import IsAdminOrSuperAdmin
from apps.audit_logs.models import log_activity
from apps.notifications.models import Notification, notify_admins, notify_user

from .models import ProviderProfile, VerificationDocument, VerificationRequest
from .serializers import (
    AdminCreateProviderSerializer,
    ProviderApplySerializer,
    ProviderProfileDetailSerializer,
    ProviderResubmitSerializer,
    ProviderSuspendSerializer,
    ProviderUpdateSerializer,
    PublicProviderSerializer,
    VerificationDecisionSerializer,
    VerificationDocumentSerializer,
    VerificationRequestSerializer,
)


@extend_schema_view(
    list=extend_schema(summary="List verified public providers", tags=["Providers"]),
    retrieve=extend_schema(summary="Get verified provider public info", tags=["Providers"]),
)
class PublicProviderViewSet(viewsets.ReadOnlyModelViewSet):
    """Public directory of approved providers (safe fields only)."""

    serializer_class = PublicProviderSerializer
    permission_classes = [AllowAny]
    filterset_fields = ["provider_type", "island", "region", "district"]
    search_fields = ["display_name", "description"]

    def get_queryset(self):
        return ProviderProfile.objects.filter(
            verification_status=ProviderProfile.VerificationStatus.APPROVED,
            user__is_active=True,
        ).select_related("island", "region", "district", "shehia")


class ProviderApplyView(APIView):
    """Submit a new Individual or Business provider registration."""

    permission_classes = [IsAuthenticated]

    @extend_schema(
        summary="Apply to become a Rental Provider",
        request=ProviderApplySerializer,
        responses={201: ProviderProfileDetailSerializer},
        tags=["Providers"],
    )
    def post(self, request):
        serializer = ProviderApplySerializer(
            data=request.data, context={"request": request}
        )
        serializer.is_valid(raise_exception=True)
        profile = serializer.save()
        return Response(
            ProviderProfileDetailSerializer(profile).data,
            status=status.HTTP_201_CREATED,
        )


class MyProviderProfileView(APIView):
    """View or update the authenticated user's own provider profile."""

    permission_classes = [IsAuthenticated]

    def _get_profile(self, user):
        return (
            ProviderProfile.objects.filter(user=user)
            .select_related("island", "region", "district", "shehia")
            .prefetch_related("verification_requests", "verification_documents")
            .first()
        )

    @extend_schema(
        summary="Get my provider profile and verification status",
        responses={200: ProviderProfileDetailSerializer},
        tags=["Providers"],
    )
    def get(self, request):
        profile = self._get_profile(request.user)
        if not profile:
            return Response(
                {"detail": "You have not submitted a provider application yet."},
                status=status.HTTP_404_NOT_FOUND,
            )
        return Response(ProviderProfileDetailSerializer(profile).data)

    @extend_schema(
        summary="Update my provider profile",
        request=ProviderUpdateSerializer,
        responses={200: ProviderProfileDetailSerializer},
        tags=["Providers"],
    )
    def patch(self, request):
        profile = self._get_profile(request.user)
        if not profile:
            return Response(
                {"detail": "You have not submitted a provider application yet."},
                status=status.HTTP_404_NOT_FOUND,
            )
        serializer = ProviderUpdateSerializer(
            instance=profile, data=request.data, partial=True
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(ProviderProfileDetailSerializer(profile).data)


class ProviderResubmitView(APIView):
    """Resubmit verification after corrections were requested or an application was rejected."""

    permission_classes = [IsAuthenticated]

    @extend_schema(
        summary="Resubmit provider profile for verification",
        request=ProviderResubmitSerializer,
        responses={201: VerificationRequestSerializer},
        tags=["Providers"],
    )
    @transaction.atomic
    def post(self, request):
        profile = ProviderProfile.objects.filter(user=request.user).first()
        if not profile:
            return Response(
                {"detail": "You have not submitted a provider application yet."},
                status=status.HTTP_404_NOT_FOUND,
            )
        if profile.verification_status not in (
            ProviderProfile.VerificationStatus.CORRECTION_REQUIRED,
            ProviderProfile.VerificationStatus.REJECTED,
        ):
            return Response(
                {
                    "detail": (
                        "You can only resubmit when your status is "
                        "Correction Required or Rejected."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = ProviderResubmitSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        profile.verification_status = ProviderProfile.VerificationStatus.PENDING
        profile.save(update_fields=["verification_status", "updated_at"])

        verification_request = VerificationRequest.objects.create(
            provider=profile,
            status=VerificationRequest.Status.PENDING,
            submission_notes=serializer.validated_data.get("submission_notes", ""),
        )
        return Response(
            VerificationRequestSerializer(verification_request).data,
            status=status.HTTP_201_CREATED,
        )


@extend_schema_view(
    list=extend_schema(summary="List verification documents", tags=["Provider Verification"]),
    retrieve=extend_schema(summary="Retrieve verification document", tags=["Provider Verification"]),
    create=extend_schema(summary="Upload verification document", tags=["Provider Verification"]),
    destroy=extend_schema(summary="Delete verification document", tags=["Provider Verification"]),
)
class VerificationDocumentViewSet(viewsets.ModelViewSet):
    """
    Restricted identity/business document endpoints.
    Providers can only access their own documents; Admins can inspect all.
    """

    serializer_class = VerificationDocumentSerializer
    permission_classes = [IsAuthenticated]
    parser_classes = [parsers.MultiPartParser, parsers.FormParser]
    http_method_names = ["get", "post", "delete", "head", "options"]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return VerificationDocument.objects.none()
        user = self.request.user
        if user.is_authenticated and user.is_platform_admin:
            return VerificationDocument.objects.select_related("provider").all()
        return VerificationDocument.objects.filter(provider__user=user)

    def create(self, request, *args, **kwargs):
        profile = ProviderProfile.objects.filter(user=request.user).first()
        if not profile:
            return Response(
                {"detail": "Apply as a provider before uploading verification documents."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        latest_request = profile.verification_requests.first()
        serializer.save(provider=profile, verification_request=latest_request)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    def destroy(self, request, *args, **kwargs):
        document = self.get_object()
        if (
            not request.user.is_platform_admin
            and document.provider.verification_status
            == ProviderProfile.VerificationStatus.APPROVED
        ):
            return Response(
                {"detail": "Approved verification documents cannot be deleted."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return super().destroy(request, *args, **kwargs)


@extend_schema_view(
    list=extend_schema(summary="List all provider profiles (Admin)", tags=["Provider Verification"]),
    retrieve=extend_schema(summary="Retrieve provider profile (Admin)", tags=["Provider Verification"]),
)
class AdminProviderProfileViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = (
        ProviderProfile.objects.select_related(
            "user", "island", "region", "district", "shehia"
        )
        .prefetch_related("verification_requests", "verification_documents")
        .all()
    )
    serializer_class = ProviderProfileDetailSerializer
    permission_classes = [IsAdminOrSuperAdmin]
    filterset_fields = ["verification_status", "provider_type", "island", "region"]
    search_fields = ["display_name", "business_name", "user__email", "contact_phone"]

    @extend_schema(
        summary="Create a provider directly (Admin)",
        request=AdminCreateProviderSerializer,
        responses={201: ProviderProfileDetailSerializer},
        tags=["Provider Verification"],
    )
    @action(detail=False, methods=["post"], url_path="create-provider")
    def create_provider(self, request):
        serializer = AdminCreateProviderSerializer(
            data=request.data, context={"request": request}
        )
        serializer.is_valid(raise_exception=True)
        profile = serializer.save()
        return Response(
            ProviderProfileDetailSerializer(profile).data,
            status=status.HTTP_201_CREATED,
        )

    @extend_schema(
        summary="Approve or reactivate a provider profile directly (Admin)",
        request=None,
        responses={200: ProviderProfileDetailSerializer},
        tags=["Provider Verification"],
    )
    @action(detail=True, methods=["post"], url_path="approve")
    @transaction.atomic
    def approve(self, request, pk=None):
        provider = self.get_object()
        provider.verification_status = ProviderProfile.VerificationStatus.APPROVED
        provider.verified_at = timezone.now()
        provider.verified_by = request.user
        provider.suspension_reason = ""
        provider.save()
        if provider.user.role == User.Role.CUSTOMER:
            provider.user.role = User.Role.PROVIDER
        provider.user.is_verified = True
        provider.user.save(update_fields=["role", "is_verified", "updated_at"])
        log_activity(
            actor=request.user,
            action="provider_approved",
            target_type="ProviderProfile",
            target_id=provider.id,
            description=f"Approved/reactivated provider '{provider.display_name}'.",
        )
        notify_user(
            recipient=provider.user,
            category=Notification.Category.PROVIDER,
            title="Provider Account Approved",
            message="Your provider profile is approved and active on RentZanzibar.",
        )
        return Response(ProviderProfileDetailSerializer(provider).data)

    @extend_schema(
        summary="Suspend a provider account (Admin)",
        request=ProviderSuspendSerializer,
        responses={200: ProviderProfileDetailSerializer},
        tags=["Provider Verification"],
    )
    @action(detail=True, methods=["post"], url_path="suspend")
    def suspend(self, request, pk=None):
        provider = self.get_object()
        serializer = ProviderSuspendSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        reason = serializer.validated_data["reason"]
        provider.verification_status = ProviderProfile.VerificationStatus.SUSPENDED
        provider.suspension_reason = reason
        provider.save(
            update_fields=["verification_status", "suspension_reason", "updated_at"]
        )
        log_activity(
            actor=request.user,
            action="provider_suspended",
            target_type="ProviderProfile",
            target_id=provider.id,
            description=f"Suspended provider '{provider.display_name}': {reason}",
        )
        notify_user(
            recipient=provider.user,
            category=Notification.Category.PROVIDER,
            title="Provider Account Suspended",
            message=f"Your provider profile has been suspended. Reason: {reason}",
        )
        notify_admins(
            category=Notification.Category.PROVIDER,
            title=f"Provider Suspended: {provider.display_name}",
            message=f"Suspended by {request.user.email}. Reason: {reason}",
        )
        return Response(ProviderProfileDetailSerializer(provider).data)


@extend_schema_view(
    list=extend_schema(summary="List provider verification requests (Admin)", tags=["Provider Verification"]),
    retrieve=extend_schema(summary="Retrieve verification request (Admin)", tags=["Provider Verification"]),
)
class AdminVerificationRequestViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = (
        VerificationRequest.objects.select_related(
            "provider", "provider__user", "reviewed_by"
        )
        .prefetch_related("documents")
        .all()
    )
    serializer_class = VerificationRequestSerializer
    permission_classes = [IsAdminOrSuperAdmin]
    filterset_fields = ["status", "provider"]
    search_fields = ["provider__display_name", "provider__user__email"]

    @extend_schema(
        summary="Approve, reject, or request corrections for a verification request",
        request=VerificationDecisionSerializer,
        responses={200: VerificationRequestSerializer},
        tags=["Provider Verification"],
    )
    @action(detail=True, methods=["post"], url_path="decision")
    def decision(self, request, pk=None):
        verification_request = self.get_object()
        if verification_request.status != VerificationRequest.Status.PENDING:
            return Response(
                {"detail": "This verification request has already been reviewed."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = VerificationDecisionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        updated = serializer.apply_decision(verification_request, request.user)
        return Response(VerificationRequestSerializer(updated).data)
