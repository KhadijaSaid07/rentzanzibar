from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    BusinessExpenseViewSet,
    MaintenanceRecordViewSet,
    OwnerDashboardSummaryView,
)

router = DefaultRouter()
router.register("maintenance", MaintenanceRecordViewSet, basename="maintenance")
router.register("expenses", BusinessExpenseViewSet, basename="expense")

urlpatterns = [
    path("owner/summary/", OwnerDashboardSummaryView.as_view(), name="owner-summary"),
    path("owner/", include(router.urls)),
]
