from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import PaymentViewSet, RefundViewSet, SecurityDepositViewSet

router = DefaultRouter()
router.register("deposits", SecurityDepositViewSet, basename="security-deposit")
router.register("refunds", RefundViewSet, basename="refund")
router.register("", PaymentViewSet, basename="payment")

urlpatterns = [
    path("payments/", include(router.urls)),
]
