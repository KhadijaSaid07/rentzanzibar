from django.core.management import call_command
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from apps.accounts.models import User
from apps.locations.models import District, Island, Region, Shehia


class LocationAPITests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_user(
            email="locadmin@rentzanzibar.test",
            password="StrongPassword123!",
            first_name="Loc",
            last_name="Admin",
            role=User.Role.ADMIN,
            is_staff=True,
        )
        self.customer = User.objects.create_user(
            email="loccustomer@rentzanzibar.test",
            password="StrongPassword123!",
            first_name="Loc",
            last_name="Customer",
            role=User.Role.CUSTOMER,
        )
        self.unguja = Island.objects.create(name="Unguja")
        self.pemba = Island.objects.create(name="Pemba")
        self.mjini_magharibi = Region.objects.create(
            island=self.unguja, name="Mjini Magharibi"
        )
        self.kusini_pemba = Region.objects.create(
            island=self.pemba, name="Kusini Pemba"
        )
        self.mjini = District.objects.create(region=self.mjini_magharibi, name="Mjini")
        self.shangani = Shehia.objects.create(district=self.mjini, name="Shangani")

    def test_public_can_browse_dependent_locations_without_login(self):
        islands_resp = self.client.get(reverse("island-list"))
        self.assertEqual(islands_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(islands_resp.data["count"], 2)

        regions_resp = self.client.get(
            reverse("region-list"), {"island": self.unguja.id}
        )
        self.assertEqual(regions_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(regions_resp.data["count"], 1)
        self.assertEqual(regions_resp.data["results"][0]["name"], "Mjini Magharibi")

        shehias_resp = self.client.get(
            reverse("shehia-list"), {"district": self.mjini.id}
        )
        self.assertEqual(shehias_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(shehias_resp.data["results"][0]["name"], "Shangani")
        self.assertEqual(shehias_resp.data["results"][0]["island_name"], "Unguja")

    def test_only_admin_can_modify_locations(self):
        # Unauthenticated blocked
        unauth_resp = self.client.post(
            reverse("shehia-list"),
            {"district": self.mjini.id, "name": "Malindi"},
            format="json",
        )
        self.assertEqual(unauth_resp.status_code, status.HTTP_401_UNAUTHORIZED)

        # Customer blocked
        self.client.force_authenticate(user=self.customer)
        cust_resp = self.client.post(
            reverse("shehia-list"),
            {"district": self.mjini.id, "name": "Malindi"},
            format="json",
        )
        self.assertEqual(cust_resp.status_code, status.HTTP_403_FORBIDDEN)

        # Admin allowed
        self.client.force_authenticate(user=self.admin)
        admin_resp = self.client.post(
            reverse("shehia-list"),
            {"district": self.mjini.id, "name": "Malindi"},
            format="json",
        )
        self.assertEqual(admin_resp.status_code, status.HTTP_201_CREATED)
        self.assertEqual(admin_resp.data["name"], "Malindi")

    def test_deleting_island_with_regions_returns_clear_400(self):
        self.client.force_authenticate(user=self.admin)
        resp = self.client.delete(reverse("island-detail", args=[self.unguja.id]))
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("detail", resp.data)

    def test_seed_command_is_idempotent(self):
        call_command("seed_zanzibar_reference_data")
        call_command("seed_zanzibar_reference_data")
        self.assertEqual(Island.objects.count(), 2)
        self.assertEqual(Region.objects.count(), 5)
        self.assertEqual(District.objects.count(), 11)
        self.assertGreater(Shehia.objects.count(), 40)
