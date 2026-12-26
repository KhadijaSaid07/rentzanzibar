"""
Compatibility middleware that maps unprefixed API paths (e.g. /auth/login/)
to /api/v1/ when a client omits the /api/v1 prefix.
"""

API_ROOT_PREFIXES = (
    "/auth/",
    "/users/",
    "/locations/",
    "/categories/",
    "/asset-types/",
    "/providers/",
    "/listings/",
    "/bookings/",
    "/payments/",
    "/staff/",
    "/maintenance/",
    "/expenses/",
    "/owner/",
    "/reviews/",
    "/complaints/",
    "/reports/",
    "/audit-logs/",
    "/notifications/",
    "/contact/",
    "/health/",
)


class ApiPrefixFallbackMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        if request.path_info.startswith(API_ROOT_PREFIXES):
            request.path_info = f"/api/v1{request.path_info}"
            request.path = f"/api/v1{request.path}"
        return self.get_response(request)
