from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import AssetTypeViewSet, RentalCategoryViewSet

router = DefaultRouter()
router.register("categories", RentalCategoryViewSet, basename="category")
router.register("asset-types", AssetTypeViewSet, basename="asset-type")

urlpatterns = [
    path("", include(router.urls)),
]
