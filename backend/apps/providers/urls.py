from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    AdminProviderProfileViewSet,
    AdminVerificationRequestViewSet,
    MyProviderProfileView,
    ProviderApplyView,
    ProviderResubmitView,
    PublicProviderViewSet,
    VerificationDocumentViewSet,
)

router = DefaultRouter()
router.register("public", PublicProviderViewSet, basename="public-provider")
router.register("documents", VerificationDocumentViewSet, basename="provider-document")
router.register(
    "admin/profiles", AdminProviderProfileViewSet, basename="admin-provider-profile"
)
router.register(
    "admin/verifications",
    AdminVerificationRequestViewSet,
    basename="admin-provider-verification",
)

urlpatterns = [
    path("providers/apply/", ProviderApplyView.as_view(), name="provider-apply"),
    path("providers/me/", MyProviderProfileView.as_view(), name="provider-me"),
    path(
        "providers/me/resubmit/",
        ProviderResubmitView.as_view(),
        name="provider-resubmit",
    ),
    path("providers/", include(router.urls)),
]
