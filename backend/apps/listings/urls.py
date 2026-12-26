from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    AdminListingViewSet,
    FavouriteViewSet,
    ProviderAssetViewSet,
    PublicListingViewSet,
)

router = DefaultRouter()
router.register("listings/my", ProviderAssetViewSet, basename="provider-asset")
router.register("listings/admin", AdminListingViewSet, basename="admin-listing")
router.register("listings/favourites", FavouriteViewSet, basename="favourite")
router.register("listings", PublicListingViewSet, basename="public-listing")

urlpatterns = [
    path("", include(router.urls)),
]
