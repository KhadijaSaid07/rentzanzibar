from django.core.management import call_command
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from apps.accounts.models import User
from apps.categories.models import AssetType, RentalCategory


class CategoryAPITests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_user(
            email="catadmin@rentzanzibar.test",
            password="StrongPassword123!",
            first_name="Cat",
            last_name="Admin",
            role=User.Role.ADMIN,
            is_staff=True,
        )
        self.customer = User.objects.create_user(
            email="catcustomer@rentzanzibar.test",
            password="StrongPassword123!",
            first_name="Cat",
            last_name="Customer",
            role=User.Role.CUSTOMER,
        )
        call_command("seed_zanzibar_reference_data")

    def test_public_can_browse_five_categories_and_filter_asset_types(self):
        cat_resp = self.client.get(reverse("category-list"))
        self.assertEqual(cat_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(cat_resp.data["count"], 5)

        qty_resp = self.client.get(
            reverse("asset-type-list"),
            {"tracking_mode": AssetType.TrackingMode.QUANTITY},
        )
        self.assertEqual(qty_resp.status_code, status.HTTP_200_OK)
        self.assertGreater(qty_resp.data["count"], 0)
        for item in qty_resp.data["results"]:
            self.assertEqual(item["tracking_mode"], AssetType.TrackingMode.QUANTITY)

    def test_admin_can_create_asset_type_and_customer_cannot(self):
        events = RentalCategory.objects.get(name="Events and Entertainment")

        self.client.force_authenticate(user=self.customer)
        cust_resp = self.client.post(
            reverse("asset-type-list"),
            {
                "category": events.id,
                "name": "Stage Platform",
                "tracking_mode": "quantity",
                "specification_fields": ["dimensions", "height_cm"],
            },
            format="json",
        )
        self.assertEqual(cust_resp.status_code, status.HTTP_403_FORBIDDEN)

        self.client.force_authenticate(user=self.admin)
        admin_resp = self.client.post(
            reverse("asset-type-list"),
            {
                "category": events.id,
                "name": "Stage Platform",
                "tracking_mode": "quantity",
                "specification_fields": ["dimensions", "height_cm"],
            },
            format="json",
        )
        self.assertEqual(admin_resp.status_code, status.HTTP_201_CREATED)
        self.assertEqual(admin_resp.data["name"], "Stage Platform")

    def test_deleting_category_with_asset_types_returns_400(self):
        self.client.force_authenticate(user=self.admin)
        vehicles = RentalCategory.objects.get(name="Vehicles")
        resp = self.client.delete(reverse("category-detail", args=[vehicles.id]))
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)
