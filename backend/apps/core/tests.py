from unittest.mock import patch

from django.db import DatabaseError
from django.test import SimpleTestCase
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient


class HealthCheckAndDocsTests(SimpleTestCase):
    """
    Tests Module 1 endpoints without requiring a live PostgreSQL password
    during unit verification, while also checking real error handling.
    """

    def setUp(self):
        self.client = APIClient()

    def test_swagger_ui_loads(self):
        response = self.client.get(reverse("api-docs"))
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_openapi_schema_generates_without_errors(self):
        response = self.client.get(reverse("api-schema"))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("RentZanzibar API", response.content.decode("utf-8"))

    @patch("apps.core.views.check_database_connection")
    def test_health_check_reports_connected(self, mock_check):
        mock_check.return_value = None
        response = self.client.get(reverse("api-health"))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["status"], "ok")
        self.assertEqual(response.data["database"], "connected")

    @patch("apps.core.views.check_database_connection")
    def test_health_check_reports_database_error_honestly(self, mock_check):
        mock_check.side_effect = DatabaseError("could not connect to server")
        response = self.client.get(reverse("api-health"))
        self.assertEqual(response.status_code, status.HTTP_503_SERVICE_UNAVAILABLE)
        self.assertEqual(response.data["status"], "error")
        self.assertEqual(response.data["database"], "disconnected")
