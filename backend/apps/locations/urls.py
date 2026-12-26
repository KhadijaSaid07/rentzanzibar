from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import DistrictViewSet, IslandViewSet, RegionViewSet, ShehiaViewSet

router = DefaultRouter()
router.register("islands", IslandViewSet, basename="island")
router.register("regions", RegionViewSet, basename="region")
router.register("districts", DistrictViewSet, basename="district")
router.register("shehias", ShehiaViewSet, basename="shehia")

urlpatterns = [
    path("locations/", include(router.urls)),
]
