from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    AdminContactMessageViewSet,
    NotificationViewSet,
    PublicContactSubmitView,
)

router = DefaultRouter()
router.register("notifications", NotificationViewSet, basename="notification")
router.register("contact/messages", AdminContactMessageViewSet, basename="contact-message")

urlpatterns = [
    path("contact/", PublicContactSubmitView.as_view(), name="public-contact"),
    path("", include(router.urls)),
]
