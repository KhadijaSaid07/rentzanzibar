from django.db import DatabaseError, connection
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from .serializers import HealthCheckSerializer


def check_database_connection():
    """Run a lightweight query to verify PostgreSQL connectivity."""
    with connection.cursor() as cursor:
        cursor.execute("SELECT 1;")
        cursor.fetchone()


class HealthCheckView(APIView):
    """
    Checks that the Django API is running and can connect to PostgreSQL.
    Returns HTTP 200 when healthy or HTTP 503 if the database is unreachable.
    """

    permission_classes = [AllowAny]

    @extend_schema(
        summary="Check API and database health",
        responses={200: HealthCheckSerializer, 503: HealthCheckSerializer},
        tags=["System"],
    )
    def get(self, request):
        db_name = connection.settings_dict.get("NAME", "")
        try:
            check_database_connection()
            return Response(
                {
                    "status": "ok",
                    "project": "RentZanzibar",
                    "database": "connected",
                    "database_name": db_name,
                },
                status=status.HTTP_200_OK,
            )
        except DatabaseError as exc:
            return Response(
                {
                    "status": "error",
                    "project": "RentZanzibar",
                    "database": "disconnected",
                    "database_name": db_name,
                    "error": str(exc),
                },
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
