from django.db.models import ProtectedError
from drf_spectacular.utils import extend_schema_view, extend_schema
from rest_framework import status, viewsets
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from apps.accounts.permissions import IsAdminOrSuperAdmin

from .models import District, Island, Region, Shehia
from .serializers import (
    DistrictSerializer,
    IslandSerializer,
    RegionSerializer,
    ShehiaSerializer,
)


class PublicReadAdminWriteViewSet(viewsets.ModelViewSet):
    """
    Allows public read-only browsing (GET) while restricting create, update,
    and delete operations to platform Administrators and Super Administrators.
    """

    def get_permissions(self):
        if self.action in ("list", "retrieve"):
            return [AllowAny()]
        return [IsAdminOrSuperAdmin()]

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        try:
            self.perform_destroy(instance)
        except ProtectedError:
            return Response(
                {
                    "detail": (
                        "Cannot delete this record because other records still "
                        "depend on it. Deactivate it instead."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )
        return Response(status=status.HTTP_204_NO_CONTENT)


@extend_schema_view(
    list=extend_schema(tags=["Locations"]),
    retrieve=extend_schema(tags=["Locations"]),
    create=extend_schema(tags=["Locations"]),
    update=extend_schema(tags=["Locations"]),
    partial_update=extend_schema(tags=["Locations"]),
    destroy=extend_schema(tags=["Locations"]),
)
class IslandViewSet(PublicReadAdminWriteViewSet):
    queryset = Island.objects.all()
    serializer_class = IslandSerializer
    filterset_fields = ["is_active"]
    search_fields = ["name"]

    def get_queryset(self):
        qs = super().get_queryset()
        if not (self.request.user.is_authenticated and self.request.user.is_platform_admin):
            return qs.filter(is_active=True)
        return qs


@extend_schema_view(
    list=extend_schema(tags=["Locations"]),
    retrieve=extend_schema(tags=["Locations"]),
    create=extend_schema(tags=["Locations"]),
    update=extend_schema(tags=["Locations"]),
    partial_update=extend_schema(tags=["Locations"]),
    destroy=extend_schema(tags=["Locations"]),
)
class RegionViewSet(PublicReadAdminWriteViewSet):
    queryset = Region.objects.select_related("island").all()
    serializer_class = RegionSerializer
    filterset_fields = ["island", "is_active"]
    search_fields = ["name", "island__name"]

    def get_queryset(self):
        qs = super().get_queryset()
        if not (self.request.user.is_authenticated and self.request.user.is_platform_admin):
            return qs.filter(is_active=True, island__is_active=True)
        return qs


@extend_schema_view(
    list=extend_schema(tags=["Locations"]),
    retrieve=extend_schema(tags=["Locations"]),
    create=extend_schema(tags=["Locations"]),
    update=extend_schema(tags=["Locations"]),
    partial_update=extend_schema(tags=["Locations"]),
    destroy=extend_schema(tags=["Locations"]),
)
class DistrictViewSet(PublicReadAdminWriteViewSet):
    queryset = District.objects.select_related("region", "region__island").all()
    serializer_class = DistrictSerializer
    filterset_fields = ["region", "region__island", "is_active"]
    search_fields = ["name", "region__name"]

    def get_queryset(self):
        qs = super().get_queryset()
        if not (self.request.user.is_authenticated and self.request.user.is_platform_admin):
            return qs.filter(is_active=True, region__is_active=True)
        return qs


@extend_schema_view(
    list=extend_schema(tags=["Locations"]),
    retrieve=extend_schema(tags=["Locations"]),
    create=extend_schema(tags=["Locations"]),
    update=extend_schema(tags=["Locations"]),
    partial_update=extend_schema(tags=["Locations"]),
    destroy=extend_schema(tags=["Locations"]),
)
class ShehiaViewSet(PublicReadAdminWriteViewSet):
    queryset = Shehia.objects.select_related(
        "district", "district__region", "district__region__island"
    ).all()
    serializer_class = ShehiaSerializer
    filterset_fields = [
        "district",
        "district__region",
        "district__region__island",
        "is_active",
    ]
    search_fields = ["name", "district__name", "district__region__name"]

    def get_queryset(self):
        qs = super().get_queryset()
        if not (self.request.user.is_authenticated and self.request.user.is_platform_admin):
            return qs.filter(is_active=True, district__is_active=True)
        return qs
