from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import BusinessStaffViewSet

router = DefaultRouter()
router.register("staff", BusinessStaffViewSet, basename="business-staff")

urlpatterns = [
    path("", include(router.urls)),
]
