from django.urls import path

from .views import AdminPlatformReportView, ExportBookingsCSVView

urlpatterns = [
    path("reports/admin-summary/", AdminPlatformReportView.as_view(), name="admin-report-summary"),
    path("reports/export/bookings/", ExportBookingsCSVView.as_view(), name="export-bookings-csv"),
]
