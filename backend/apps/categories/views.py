from django.db.models import Prefetch, ProtectedError
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import status, viewsets
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from apps.accounts.permissions import IsAdminOrSuperAdmin

from .models import AssetType, RentalCategory
from .serializers import AssetTypeSerializer, RentalCategorySerializer


@extend_schema_view(
    list=extend_schema(tags=["Categories"]),
    retrieve=extend_schema(tags=["Categories"]),
    create=extend_schema(tags=["Categories"]),
    update=extend_schema(tags=["Categories"]),
    partial_update=extend_schema(tags=["Categories"]),
    destroy=extend_schema(tags=["Categories"]),
)
class RentalCategoryViewSet(viewsets.ModelViewSet):
    queryset = RentalCategory.objects.all()
    serializer_class = RentalCategorySerializer
    filterset_fields = ["is_active"]
    search_fields = ["name", "description"]
    ordering_fields = ["display_order", "name"]

    def get_permissions(self):
        if self.action in ("list", "retrieve"):
            return [AllowAny()]
        return [IsAdminOrSuperAdmin()]

    def get_queryset(self):
        is_admin = (
            self.request.user.is_authenticated and self.request.user.is_platform_admin
        )
        if is_admin:
            return RentalCategory.objects.prefetch_related("asset_types").all()
        return RentalCategory.objects.filter(is_active=True).prefetch_related(
            Prefetch("asset_types", queryset=AssetType.objects.filter(is_active=True))
        )

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        try:
            self.perform_destroy(instance)
        except ProtectedError:
            return Response(
                {
                    "detail": (
                        "Cannot delete this category because asset types still "
                        "belong to it. Deactivate it instead."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )
        return Response(status=status.HTTP_204_NO_CONTENT)


@extend_schema_view(
    list=extend_schema(tags=["Categories"]),
    retrieve=extend_schema(tags=["Categories"]),
    create=extend_schema(tags=["Categories"]),
    update=extend_schema(tags=["Categories"]),
    partial_update=extend_schema(tags=["Categories"]),
    destroy=extend_schema(tags=["Categories"]),
)
class AssetTypeViewSet(viewsets.ModelViewSet):
    queryset = AssetType.objects.select_related("category").all()
    serializer_class = AssetTypeSerializer
    filterset_fields = ["category", "tracking_mode", "is_active"]
    search_fields = ["name", "description", "category__name"]
    ordering_fields = ["name", "category__display_order"]

    def get_permissions(self):
        if self.action in ("list", "retrieve"):
            return [AllowAny()]
        return [IsAdminOrSuperAdmin()]

    def get_queryset(self):
        qs = super().get_queryset()
        if not (self.request.user.is_authenticated and self.request.user.is_platform_admin):
            return qs.filter(is_active=True, category__is_active=True)
        return qs

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        try:
            self.perform_destroy(instance)
        except ProtectedError:
            return Response(
                {
                    "detail": (
                        "Cannot delete this asset type because listings still "
                        "use it. Deactivate it instead."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )
        return Response(status=status.HTTP_204_NO_CONTENT)
