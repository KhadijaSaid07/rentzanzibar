from drf_spectacular.utils import OpenApiParameter, extend_schema, extend_schema_view
from rest_framework import parsers, status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, BasePermission, IsAuthenticated
from rest_framework.response import Response

from apps.accounts.permissions import IsAdminOrSuperAdmin
from apps.providers.models import ProviderProfile

from .filters import PublicAssetFilter
from .models import Asset, AssetImage, Favourite
from .serializers import (
    AdminAssetDecisionSerializer,
    AssetImageSerializer,
    FavouriteSerializer,
    ProviderAssetSerializer,
    PublicAssetDetailSerializer,
    PublicAssetListSerializer,
)


class IsApprovedProvider(BasePermission):
    """Allows asset creation/management only for verified, approved providers."""

    message = "Your provider profile must be approved before managing rental listings."

    def has_permission(self, request, view):
        user = request.user
        if not (user and user.is_authenticated):
            return False
        profile = ProviderProfile.objects.filter(user=user).first()
        return bool(profile and profile.is_approved)


@extend_schema_view(
    list=extend_schema(summary="Browse public approved rental listings", tags=["Marketplace"]),
    retrieve=extend_schema(summary="View public rental listing details", tags=["Marketplace"]),
)
class PublicListingViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Public marketplace browsing endpoints (no login required).
    Only returns approved listings belonging to approved, active providers.
    """

    permission_classes = [AllowAny]
    filterset_class = PublicAssetFilter
    search_fields = [
        "title",
        "description",
        "category__name",
        "asset_type__name",
        "region__name",
        "district__name",
        "shehia__name",
    ]
    ordering_fields = ["price_amount", "created_at", "is_featured"]

    def get_queryset(self):
        return (
            Asset.objects.filter(
                status=Asset.Status.APPROVED,
                provider__verification_status=ProviderProfile.VerificationStatus.APPROVED,
                provider__user__is_active=True,
            )
            .select_related(
                "provider",
                "responsible_staff",
                "responsible_staff__user",
                "category",
                "asset_type",
                "island",
                "region",
                "district",
                "shehia",
            )
            .prefetch_related("images", "features")
        )

    def get_serializer_class(self):
        if self.action == "retrieve":
            return PublicAssetDetailSerializer
        return PublicAssetListSerializer

    @extend_schema(
        summary="Compare up to 4 approved rental listings side by side",
        parameters=[
            OpenApiParameter(
                name="ids",
                description="Comma-separated listing IDs (e.g. 1,2,3)",
                required=True,
                type=str,
            )
        ],
        responses={200: PublicAssetDetailSerializer(many=True)},
        tags=["Marketplace"],
    )
    @action(detail=False, methods=["get"], url_path="compare")
    def compare(self, request):
        raw_ids = request.query_params.get("ids", "")
        try:
            id_list = [int(i.strip()) for i in raw_ids.split(",") if i.strip()]
        except ValueError:
            return Response(
                {"detail": "ids must be a comma-separated list of integers."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if len(id_list) < 2 or len(id_list) > 4:
            return Response(
                {"detail": "Provide between 2 and 4 listing IDs to compare."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        listings = self.get_queryset().filter(id__in=id_list)
        serializer = PublicAssetDetailSerializer(
            listings, many=True, context={"request": request}
        )
        return Response(serializer.data)

    @extend_schema(
        summary="Get related approved listings in the same category",
        responses={200: PublicAssetListSerializer(many=True)},
        tags=["Marketplace"],
    )
    @action(detail=True, methods=["get"], url_path="related")
    def related(self, request, pk=None):
        listing = self.get_object()
        related_qs = (
            self.get_queryset()
            .filter(category=listing.category)
            .exclude(id=listing.id)[:4]
        )
        serializer = PublicAssetListSerializer(
            related_qs, many=True, context={"request": request}
        )
        return Response(serializer.data)


@extend_schema_view(
    list=extend_schema(summary="List my rental assets (Approved Provider)", tags=["Provider Assets"]),
    retrieve=extend_schema(summary="Get my rental asset details", tags=["Provider Assets"]),
    create=extend_schema(summary="Create a new rental asset", tags=["Provider Assets"]),
    partial_update=extend_schema(summary="Update my rental asset", tags=["Provider Assets"]),
    destroy=extend_schema(summary="Archive or delete my rental asset", tags=["Provider Assets"]),
)
class ProviderAssetViewSet(viewsets.ModelViewSet):
    """Asset management endpoints for approved Rental Providers."""

    serializer_class = ProviderAssetSerializer
    permission_classes = [IsApprovedProvider]
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]
    filterset_fields = ["status", "category", "asset_type", "island"]
    search_fields = ["title", "description"]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Asset.objects.none()
        return (
            Asset.objects.filter(provider__user=self.request.user)
            .select_related(
                "provider",
                "responsible_staff",
                "responsible_staff__user",
                "category",
                "asset_type",
                "island",
                "region",
                "district",
                "shehia",
            )
            .prefetch_related("images", "features")
        )

    def get_serializer_context(self):
        context = super().get_serializer_context()
        if not getattr(self, "swagger_fake_view", False) and self.request.user.is_authenticated:
            context["provider"] = ProviderProfile.objects.filter(
                user=self.request.user
            ).first()
        return context

    def destroy(self, request, *args, **kwargs):
        asset = self.get_object()
        # Preserve history for approved listings by archiving instead of hard-deleting
        if asset.status == Asset.Status.APPROVED:
            asset.status = Asset.Status.ARCHIVED
            asset.is_featured = False
            asset.save(update_fields=["status", "is_featured", "updated_at"])
            return Response(
                {"message": "Listing archived successfully."},
                status=status.HTTP_200_OK,
            )
        return super().destroy(request, *args, **kwargs)

    @extend_schema(
        summary="Submit a draft or rejected listing for admin approval",
        request=None,
        responses={200: ProviderAssetSerializer},
        tags=["Provider Assets"],
    )
    @action(detail=True, methods=["post"], url_path="submit")
    def submit(self, request, pk=None):
        asset = self.get_object()
        if asset.status not in (Asset.Status.DRAFT, Asset.Status.REJECTED):
            return Response(
                {"detail": "Only draft or rejected listings can be submitted for approval."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        asset.status = Asset.Status.PENDING_APPROVAL
        asset.rejection_reason = ""
        asset.save(update_fields=["status", "rejection_reason", "updated_at"])
        return Response(ProviderAssetSerializer(asset, context={"request": request}).data)

    @extend_schema(
        summary="Upload a photograph for this rental asset",
        request=AssetImageSerializer,
        responses={201: AssetImageSerializer},
        tags=["Provider Assets"],
    )
    @action(
        detail=True,
        methods=["post"],
        url_path="images",
        parser_classes=[parsers.MultiPartParser, parsers.FormParser],
    )
    def upload_image(self, request, pk=None):
        asset = self.get_object()
        serializer = AssetImageSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        is_primary = serializer.validated_data.get("is_primary", False)
        if is_primary:
            asset.images.update(is_primary=False)
        image = serializer.save(asset=asset)
        return Response(
            AssetImageSerializer(image, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )

    @extend_schema(
        summary="Delete a photograph from this rental asset",
        responses={204: None},
        tags=["Provider Assets"],
    )
    @action(detail=True, methods=["delete"], url_path=r"images/(?P<image_id>\d+)")
    def delete_image(self, request, pk=None, image_id=None):
        asset = self.get_object()
        image = AssetImage.objects.filter(id=image_id, asset=asset).first()
        if not image:
            return Response(
                {"detail": "Image not found."}, status=status.HTTP_404_NOT_FOUND
            )
        image.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


@extend_schema_view(
    list=extend_schema(summary="List all listings for moderation (Admin)", tags=["Listing Moderation"]),
    retrieve=extend_schema(summary="Inspect listing details (Admin)", tags=["Listing Moderation"]),
)
class AdminListingViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = (
        Asset.objects.select_related(
            "provider",
            "category",
            "asset_type",
            "island",
            "region",
            "district",
            "shehia",
        )
        .prefetch_related("images", "features")
        .all()
    )
    serializer_class = ProviderAssetSerializer
    permission_classes = [IsAdminOrSuperAdmin]
    filterset_fields = ["status", "category", "island", "provider", "is_featured", "is_demo"]
    search_fields = ["title", "description", "provider__display_name"]

    @extend_schema(
        summary="Approve, reject, or suspend a rental listing (Admin)",
        request=AdminAssetDecisionSerializer,
        responses={200: ProviderAssetSerializer},
        tags=["Listing Moderation"],
    )
    @action(detail=True, methods=["post"], url_path="decision")
    def decision(self, request, pk=None):
        asset = self.get_object()
        serializer = AdminAssetDecisionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        updated = serializer.apply_decision(asset, request.user)
        return Response(
            ProviderAssetSerializer(updated, context={"request": request}).data
        )


@extend_schema_view(
    list=extend_schema(summary="List my saved favourite rentals", tags=["Favourites"]),
    create=extend_schema(summary="Save a rental listing to favourites", tags=["Favourites"]),
    destroy=extend_schema(summary="Remove a rental listing from favourites", tags=["Favourites"]),
)
class FavouriteViewSet(viewsets.ModelViewSet):
    serializer_class = FavouriteSerializer
    permission_classes = [IsAuthenticated]
    http_method_names = ["get", "post", "delete", "head", "options"]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Favourite.objects.none()
        return Favourite.objects.filter(user=self.request.user).select_related(
            "asset",
            "asset__provider",
            "asset__category",
            "asset__asset_type",
            "asset__island",
            "asset__region",
            "asset__district",
            "asset__shehia",
        )

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        fav, created = Favourite.objects.get_or_create(
            user=request.user, asset=serializer.validated_data["asset"]
        )
        out = self.get_serializer(fav)
        return Response(
            out.data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )
