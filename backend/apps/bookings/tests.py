from datetime import timedelta

from django.core.management import call_command
from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from apps.accounts.models import User
from apps.bookings.models import Booking
from apps.categories.models import AssetType, RentalCategory
from apps.listings.models import Asset
from apps.locations.models import District, Island, Region
from apps.providers.models import ProviderProfile


class BookingAndAvailabilityTests(APITestCase):
    def setUp(self):
        call_command("seed_zanzibar_reference_data")

        self.owner = User.objects.create_user(
            email="bookowner@rentzanzibar.test",
            password="StrongPassword123!",
            first_name="Owner",
            last_name="Zanzibar",
            role=User.Role.PROVIDER,
            is_verified=True,
        )
        self.customer1 = User.objects.create_user(
            email="cust1@rentzanzibar.test",
            password="StrongPassword123!",
            first_name="Customer",
            last_name="One",
            role=User.Role.CUSTOMER,
        )
        self.customer2 = User.objects.create_user(
            email="cust2@rentzanzibar.test",
            password="StrongPassword123!",
            first_name="Customer",
            last_name="Two",
            role=User.Role.CUSTOMER,
        )

        unguja = Island.objects.get(name="Unguja")
        region = Region.objects.get(name="Mjini Magharibi")
        district = District.objects.get(name="Mjini")

        self.provider = ProviderProfile.objects.create(
            user=self.owner,
            provider_type=ProviderProfile.ProviderType.BUSINESS,
            display_name="Unguja Verified Rentals",
            business_name="Unguja Verified Rentals Ltd",
            contact_phone="+255777000999",
            contact_email="bookowner@rentzanzibar.test",
            island=unguja,
            region=region,
            district=district,
            verification_status=ProviderProfile.VerificationStatus.APPROVED,
        )

        vehicles = RentalCategory.objects.get(name="Vehicles")
        car_type = AssetType.objects.get(category=vehicles, name="Car")
        events = RentalCategory.objects.get(name="Events and Entertainment")
        chairs_type = AssetType.objects.get(category=events, name="Chairs")

        self.car = Asset.objects.create(
            provider=self.provider,
            category=vehicles,
            asset_type=car_type,
            title="Demo 4x4 SUV",
            description="SUV for Unguja tours.",
            island=unguja,
            region=region,
            district=district,
            price_amount="100000.00",
            currency="TZS",
            pricing_period=Asset.PricingPeriod.DAILY,
            security_deposit="150000.00",
            delivery_available=True,
            delivery_fee="20000.00",
            total_quantity=1,
            available_quantity=1,
            status=Asset.Status.APPROVED,
        )
        self.chairs = Asset.objects.create(
            provider=self.provider,
            category=events,
            asset_type=chairs_type,
            title="Demo Event Chairs",
            description="100 white chairs.",
            island=unguja,
            region=region,
            district=district,
            price_amount="1500.00",
            currency="TZS",
            pricing_period=Asset.PricingPeriod.DAILY,
            security_deposit="0.00",
            total_quantity=100,
            available_quantity=100,
            status=Asset.Status.APPROVED,
        )

        today = timezone.localdate()
        self.d1 = (today + timedelta(days=5)).isoformat()
        self.d2 = (today + timedelta(days=7)).isoformat()

    def test_public_availability_check_and_pending_does_not_block(self):
        # Unauthenticated availability check works
        resp = self.client.get(
            reverse("booking-check-availability"),
            {"asset": self.car.id, "start_date": self.d1, "end_date": self.d2, "quantity": 1},
        )
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertTrue(resp.data["available"])
        self.assertEqual(resp.data["rental_days"], 3)
        self.assertEqual(resp.data["rental_subtotal"], "300000.00")

        # Customer 1 and Customer 2 can both submit PENDING requests for the same dates
        self.client.force_authenticate(user=self.customer1)
        b1 = self.client.post(
            reverse("booking-list"),
            {"asset": self.car.id, "start_date": self.d1, "end_date": self.d2, "quantity": 1},
            format="json",
        )
        self.assertEqual(b1.status_code, status.HTTP_201_CREATED)

        self.client.force_authenticate(user=self.customer2)
        b2 = self.client.post(
            reverse("booking-list"),
            {"asset": self.car.id, "start_date": self.d1, "end_date": self.d2, "quantity": 1},
            format="json",
        )
        self.assertEqual(b2.status_code, status.HTTP_201_CREATED)

        # Provider approves both, confirms b1 -> confirming b2 MUST return 409 Conflict
        self.client.force_authenticate(user=self.owner)
        self.client.post(
            reverse("booking-provider-decision", args=[b1.data["id"]]),
            {"decision": "approve"},
            format="json",
        )
        self.client.post(
            reverse("booking-provider-decision", args=[b2.data["id"]]),
            {"decision": "approve"},
            format="json",
        )
        c1 = self.client.post(reverse("booking-confirm", args=[b1.data["id"]]))
        self.assertEqual(c1.status_code, status.HTTP_200_OK)
        self.assertEqual(c1.data["status"], Booking.Status.CONFIRMED)

        c2 = self.client.post(reverse("booking-confirm", args=[b2.data["id"]]))
        self.assertEqual(c2.status_code, status.HTTP_409_CONFLICT)

        # Transition confirmed -> active -> completed and check status history
        t1 = self.client.post(
            reverse("booking-transition", args=[b1.data["id"]]),
            {"status": "active", "note": "Handed over keys."},
            format="json",
        )
        self.assertEqual(t1.status_code, status.HTTP_200_OK)
        t2 = self.client.post(
            reverse("booking-transition", args=[b1.data["id"]]),
            {"status": "completed", "note": "Returned in good condition."},
            format="json",
        )
        self.assertEqual(t2.status_code, status.HTTP_200_OK)
        self.assertGreaterEqual(len(t2.data["status_history"]), 4)

    def test_quantity_asset_overbooking_and_maintenance_block(self):
        # Owner blocks 20 chairs for maintenance -> 80 remaining
        self.client.force_authenticate(user=self.owner)
        blk = self.client.post(
            reverse("availability-block-list"),
            {
                "asset": self.chairs.id,
                "block_type": "maintenance",
                "start_date": self.d1,
                "end_date": self.d2,
                "blocked_quantity": 20,
                "reason": "Repainting 20 chairs",
            },
            format="json",
        )
        self.assertEqual(blk.status_code, status.HTTP_201_CREATED)

        # Customer 1 requests 60 chairs -> OK; Customer 2 requests 30 chairs -> rejected (only 20 left after confirm)
        self.client.force_authenticate(user=self.customer1)
        b1 = self.client.post(
            reverse("booking-list"),
            {"asset": self.chairs.id, "start_date": self.d1, "end_date": self.d2, "quantity": 60},
            format="json",
        )
        self.assertEqual(b1.status_code, status.HTTP_201_CREATED)

        self.client.force_authenticate(user=self.owner)
        self.client.post(
            reverse("booking-provider-decision", args=[b1.data["id"]]),
            {"decision": "approve"},
            format="json",
        )
        self.client.post(reverse("booking-confirm", args=[b1.data["id"]]))

        # Only 20 chairs remain (100 - 20 maintenance - 60 confirmed)
        self.client.force_authenticate(user=self.customer2)
        overbook = self.client.post(
            reverse("booking-list"),
            {"asset": self.chairs.id, "start_date": self.d1, "end_date": self.d2, "quantity": 30},
            format="json",
        )
        self.assertEqual(overbook.status_code, status.HTTP_400_BAD_REQUEST)

        exact_fit = self.client.post(
            reverse("booking-list"),
            {"asset": self.chairs.id, "start_date": self.d1, "end_date": self.d2, "quantity": 20},
            format="json",
        )
        self.assertEqual(exact_fit.status_code, status.HTTP_201_CREATED)
