"""
Root URL configuration for RentZanzibar backend.
"""

from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path, re_path
from django.views.static import serve
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

from apps.core.views import HealthCheckView

urlpatterns = [
    path("admin/", admin.site.urls),
    # OpenAPI schema and Swagger UI
    path("api/schema/", SpectacularAPIView.as_view(), name="api-schema"),
    path(
        "api/docs/",
        SpectacularSwaggerView.as_view(url_name="api-schema"),
        name="api-docs",
    ),
    # System health check (verifies API and PostgreSQL connectivity)
    path("api/v1/health/", HealthCheckView.as_view(), name="api-health"),
    # Module 2: Authentication and user management
    path("api/v1/", include("apps.accounts.urls")),
    # Module 3: Zanzibar locations and rental categories
    path("api/v1/", include("apps.locations.urls")),
    path("api/v1/", include("apps.categories.urls")),
    # Module 4: Provider registration and verification
    path("api/v1/", include("apps.providers.urls")),
    # Module 5: Asset registration and listing approval
    path("api/v1/", include("apps.listings.urls")),
    # Module 7: Availability and booking management
    path("api/v1/", include("apps.bookings.urls")),
    # Module 8: Payments, deposits, and commissions
    path("api/v1/", include("apps.payments.urls")),
    # Module 9: Business staff, maintenance, expenses, and owner summary
    path("api/v1/", include("apps.staff.urls")),
    path("api/v1/", include("apps.maintenance.urls")),
    # Module 10 & 11: Reviews, complaints, and platform reports / CSV export
    path("api/v1/", include("apps.reviews.urls")),
    path("api/v1/", include("apps.reports.urls")),
    # Audit logs, notifications, and public contact inbox
    path("api/v1/", include("apps.audit_logs.urls")),
    path("api/v1/", include("apps.notifications.urls")),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
else:
    urlpatterns += [
        re_path(
            r"^media/(?P<path>.*)$",
            serve,
            {"document_root": settings.MEDIA_ROOT},
        ),
    ]
