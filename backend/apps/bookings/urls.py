from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import AvailabilityBlockViewSet, BookingViewSet, CheckAvailabilityView

router = DefaultRouter()
router.register(
    "availability-blocks", AvailabilityBlockViewSet, basename="availability-block"
)
router.register("", BookingViewSet, basename="booking")

urlpatterns = [
    path(
        "bookings/check-availability/",
        CheckAvailabilityView.as_view(),
        name="booking-check-availability",
    ),
    path("bookings/", include(router.urls)),
]
