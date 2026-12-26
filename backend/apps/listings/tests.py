from io import BytesIO
import tempfile

from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from django.test import override_settings
from django.urls import reverse
from PIL import Image
from rest_framework import status
from rest_framework.test import APITestCase

from apps.accounts.models import User
from apps.categories.models import AssetType, RentalCategory
from apps.listings.models import Asset
from apps.locations.models import District, Island, Region, Shehia
from apps.providers.models import ProviderProfile


def make_test_image(name="sample.png"):
    buffer = BytesIO()
    img = Image.new("RGB", (200, 150), color=(24, 59, 58))
    img.save(buffer, format="PNG")
    buffer.seek(0)
    return SimpleUploadedFile(name, buffer.read(), content_type="image/png")


@override_settings(MEDIA_ROOT=tempfile.mkdtemp())
class ListingWorkflowTests(APITestCase):
    def setUp(self):
        call_command("seed_zanzibar_reference_data")

        self.admin = User.objects.create_user(
            email="listadmin@rentzanzibar.test",
            password="StrongPassword123!",
            first_name="List",
            last_name="Admin",
            role=User.Role.ADMIN,
            is_staff=True,
        )
        self.approved_owner = User.objects.create_user(
            email="owner@rentzanzibar.test",
            password="StrongPassword123!",
            first_name="Hassan",
            last_name="Khamis",
            role=User.Role.PROVIDER,
            is_verified=True,
        )
        self.pending_owner = User.objects.create_user(
            email="pending@rentzanzibar.test",
            password="StrongPassword123!",
            first_name="Pending",
            last_name="User",
            role=User.Role.CUSTOMER,
        )
        self.customer = User.objects.create_user(
            email="buyer@rentzanzibar.test",
            password="StrongPassword123!",
            first_name="Mwanaisha",
            last_name="Juma",
            role=User.Role.CUSTOMER,
        )

        self.unguja = Island.objects.get(name="Unguja")
        self.mjini_magharibi = Region.objects.get(name="Mjini Magharibi")
        self.mjini = District.objects.get(name="Mjini")
        self.shangani = Shehia.objects.get(name="Shangani", district=self.mjini)

        self.approved_provider = ProviderProfile.objects.create(
            user=self.approved_owner,
            provider_type=ProviderProfile.ProviderType.BUSINESS,
            display_name="Zanzibar Rentals Demo",
            business_name="Zanzibar Rentals Demo Ltd",
            contact_phone="+255777111222",
            contact_email="owner@rentzanzibar.test",
            island=self.unguja,
            region=self.mjini_magharibi,
            district=self.mjini,
            shehia=self.shangani,
            verification_status=ProviderProfile.VerificationStatus.APPROVED,
        )
        self.pending_provider = ProviderProfile.objects.create(
            user=self.pending_owner,
            provider_type=ProviderProfile.ProviderType.INDIVIDUAL,
            display_name="Pending Provider",
            contact_phone="+255777333444",
            contact_email="pending@rentzanzibar.test",
            island=self.unguja,
            region=self.mjini_magharibi,
            district=self.mjini,
            verification_status=ProviderProfile.VerificationStatus.PENDING,
        )

        self.vehicles_cat = RentalCategory.objects.get(name="Vehicles")
        self.car_type = AssetType.objects.get(category=self.vehicles_cat, name="Car")
        self.events_cat = RentalCategory.objects.get(name="Events and Entertainment")
        self.chairs_type = AssetType.objects.get(category=self.events_cat, name="Chairs")

    def _car_payload(self, **overrides):
        data = {
            "category": self.vehicles_cat.id,
            "asset_type": self.car_type.id,
            "title": "Demo Compact SUV Automatic",
            "description": "Clean air-conditioned SUV for Unguja travel.",
            "island": self.unguja.id,
            "region": self.mjini_magharibi.id,
            "district": self.mjini.id,
            "shehia": self.shangani.id,
            "exact_address": "Private Garage #9, Shangani",
            "price_amount": "120000.00",
            "currency": "TZS",
            "pricing_period": "daily",
            "security_deposit": "200000.00",
            "delivery_available": True,
            "delivery_fee": "25000.00",
            "total_quantity": 1,
            "available_quantity": 1,
            "specifications": {"transmission": "Automatic", "seats": 5},
            "feature_names": ["Air Conditioning", "Bluetooth Audio"],
            "submit_for_approval": True,
        }
        data.update(overrides)
        return data

    def test_pending_provider_cannot_create_listing(self):
        self.client.force_authenticate(user=self.pending_owner)
        resp = self.client.post(
            reverse("provider-asset-list"), self._car_payload(), format="json"
        )
        self.assertEqual(resp.status_code, status.HTTP_403_FORBIDDEN)

    def test_individual_vs_quantity_validation(self):
        self.client.force_authenticate(user=self.approved_owner)

        # Individual asset type cannot have total_quantity > 1
        bad_individual = self._car_payload(total_quantity=3, available_quantity=3)
        resp1 = self.client.post(
            reverse("provider-asset-list"), bad_individual, format="json"
        )
        self.assertEqual(resp1.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("total_quantity", resp1.data)

        # Quantity-based asset type (Chairs) allows 100 total, 40 available
        chairs_payload = self._car_payload(
            category=self.events_cat.id,
            asset_type=self.chairs_type.id,
            title="Demo Banquet Chairs Set",
            total_quantity=100,
            available_quantity=40,
            price_amount="1500.00",
        )
        resp2 = self.client.post(
            reverse("provider-asset-list"), chairs_payload, format="json"
        )
        self.assertEqual(resp2.status_code, status.HTTP_201_CREATED)
        self.assertEqual(resp2.data["total_quantity"], 100)
        self.assertEqual(resp2.data["available_quantity"], 40)

    def test_listing_approval_public_visibility_reapproval_and_favourites(self):
        # 1. Approved provider creates listing submitted for approval
        self.client.force_authenticate(user=self.approved_owner)
        create_resp = self.client.post(
            reverse("provider-asset-list"), self._car_payload(), format="json"
        )
        self.assertEqual(create_resp.status_code, status.HTTP_201_CREATED)
        self.assertEqual(create_resp.data["status"], Asset.Status.PENDING_APPROVAL)
        asset_id = create_resp.data["id"]

        # Upload a valid listing photo
        img_resp = self.client.post(
            reverse("provider-asset-upload-image", args=[asset_id]),
            {"image": make_test_image(), "caption": "Front view", "is_primary": True},
            format="multipart",
        )
        self.assertEqual(img_resp.status_code, status.HTTP_201_CREATED)

        # Pending listing must NOT appear in public marketplace
        self.client.force_authenticate(user=None)
        public_before = self.client.get(reverse("public-listing-list"))
        self.assertEqual(public_before.data["count"], 0)

        # 2. Admin approves listing and marks it featured
        self.client.force_authenticate(user=self.admin)
        approve_resp = self.client.post(
            reverse("admin-listing-decision", args=[asset_id]),
            {"decision": "approved", "is_featured": True},
            format="json",
        )
        self.assertEqual(approve_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(approve_resp.data["status"], Asset.Status.APPROVED)
        self.assertTrue(approve_resp.data["is_featured"])

        # 3. Public visitor can view list & details WITHOUT login, and exact_address is hidden
        self.client.force_authenticate(user=None)
        public_list = self.client.get(reverse("public-listing-list"), {"island": self.unguja.id})
        self.assertEqual(public_list.status_code, status.HTTP_200_OK)
        self.assertEqual(public_list.data["count"], 1)

        public_detail = self.client.get(reverse("public-listing-detail", args=[asset_id]))
        self.assertEqual(public_detail.status_code, status.HTTP_200_OK)
        self.assertNotIn("exact_address", public_detail.data)
        self.assertEqual(len(public_detail.data["images"]), 1)
        self.assertEqual(len(public_detail.data["features"]), 2)

        # 4. Customer saves listing to favourites (unauthenticated blocked)
        unauth_fav = self.client.post(reverse("favourite-list"), {"asset": asset_id}, format="json")
        self.assertEqual(unauth_fav.status_code, status.HTTP_401_UNAUTHORIZED)

        self.client.force_authenticate(user=self.customer)
        fav_resp = self.client.post(reverse("favourite-list"), {"asset": asset_id}, format="json")
        self.assertEqual(fav_resp.status_code, status.HTTP_201_CREATED)

        # 5. Owner changes price -> automatically resets approved listing to pending_approval
        self.client.force_authenticate(user=self.approved_owner)
        patch_resp = self.client.patch(
            reverse("provider-asset-detail", args=[asset_id]),
            {"price_amount": "150000.00"},
            format="json",
        )
        self.assertEqual(patch_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(patch_resp.data["status"], Asset.Status.PENDING_APPROVAL)

        # Hidden from public marketplace until re-approved
        self.client.force_authenticate(user=None)
        public_after_edit = self.client.get(reverse("public-listing-list"))
        self.assertEqual(public_after_edit.data["count"], 0)

    def test_compare_approved_listings(self):
        self.client.force_authenticate(user=self.approved_owner)
        r1 = self.client.post(reverse("provider-asset-list"), self._car_payload(title="Demo Car A"), format="json")
        r2 = self.client.post(reverse("provider-asset-list"), self._car_payload(title="Demo Car B"), format="json")
        id1, id2 = r1.data["id"], r2.data["id"]

        self.client.force_authenticate(user=self.admin)
        self.client.post(reverse("admin-listing-decision", args=[id1]), {"decision": "approved"}, format="json")
        self.client.post(reverse("admin-listing-decision", args=[id2]), {"decision": "approved"}, format="json")

        self.client.force_authenticate(user=None)
        compare_resp = self.client.get(reverse("public-listing-compare"), {"ids": f"{id1},{id2}"})
        self.assertEqual(compare_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(len(compare_resp.data), 2)
