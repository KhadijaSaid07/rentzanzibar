from datetime import timedelta
from decimal import Decimal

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


class ReviewsComplaintsAndReportsTests(APITestCase):
    def setUp(self):
        call_command("seed_zanzibar_reference_data")
        self.admin = User.objects.create_user(
            email="repadmin@rentzanzibar.test",
            password="StrongPassword123!",
            first_name="Rep",
            last_name="Admin",
            role=User.Role.ADMIN,
            is_staff=True,
        )
        self.owner = User.objects.create_user(
            email="repowner@rentzanzibar.test",
            password="StrongPassword123!",
            first_name="Rep",
            last_name="Owner",
            role=User.Role.PROVIDER,
            is_verified=True,
        )
        self.customer = User.objects.create_user(
            email="repcust@rentzanzibar.test",
            password="StrongPassword123!",
            first_name="Rep",
            last_name="Customer",
            role=User.Role.CUSTOMER,
        )

        unguja = Island.objects.get(name="Unguja")
        region = Region.objects.get(name="Mjini Magharibi")
        district = District.objects.get(name="Mjini")
        provider = ProviderProfile.objects.create(
            user=self.owner,
            provider_type=ProviderProfile.ProviderType.INDIVIDUAL,
            display_name="Demo Villa Host",
            contact_phone="+255675788310",
            contact_email="repowner@rentzanzibar.test",
            island=unguja,
            region=region,
            district=district,
            verification_status=ProviderProfile.VerificationStatus.APPROVED,
        )
        cat = RentalCategory.objects.get(name="Properties and Spaces")
        house = AssetType.objects.get(category=cat, name="House")
        self.asset = Asset.objects.create(
            provider=provider,
            category=cat,
            asset_type=house,
            title="Demo Stone Town House",
            description="Historic house.",
            island=unguja,
            region=region,
            district=district,
            price_amount="150000.00",
            currency="TZS",
            pricing_period=Asset.PricingPeriod.DAILY,
            total_quantity=1,
            available_quantity=1,
            status=Asset.Status.APPROVED,
        )
        today = timezone.localdate()
        self.completed_booking = Booking.objects.create(
            asset=self.asset,
            provider=provider,
            customer=self.customer,
            start_date=today - timedelta(days=3),
            end_date=today - timedelta(days=1),
            quantity=1,
            currency="TZS",
            unit_price=Decimal("150000.00"),
            rental_days=3,
            rental_subtotal=Decimal("450000.00"),
            total_amount=Decimal("450000.00"),
            status=Booking.Status.COMPLETED,
        )

    def test_review_complaint_admin_report_and_csv_export(self):
        # Customer submits verified review for completed booking
        self.client.force_authenticate(user=self.customer)
        rev = self.client.post(
            reverse("review-list"),
            {"booking": self.completed_booking.id, "rating": 5, "comment": "Very clean and smooth handover."},
            format="json",
        )
        self.assertEqual(rev.status_code, status.HTTP_201_CREATED)

        # Public can read reviews without login
        self.client.force_authenticate(user=None)
        pub_revs = self.client.get(reverse("review-list"), {"asset": self.asset.id})
        self.assertEqual(pub_revs.status_code, status.HTTP_200_OK)
        self.assertEqual(pub_revs.data["count"], 1)

        # Customer submits complaint -> Admin resolves it
        self.client.force_authenticate(user=self.customer)
        comp = self.client.post(
            reverse("complaint-list"),
            {"booking": self.completed_booking.id, "subject": "Late key pickup", "description": "Waited 20 mins."},
            format="json",
        )
        self.assertEqual(comp.status_code, status.HTTP_201_CREATED)

        self.client.force_authenticate(user=self.admin)
        resolved = self.client.patch(
            reverse("complaint-detail", args=[comp.data["id"]]),
            {"status": "resolved", "admin_resolution_note": "Spoke with provider."},
            format="json",
        )
        self.assertEqual(resolved.status_code, status.HTTP_200_OK)
        self.assertEqual(resolved.data["status"], "resolved")

        # Admin platform report & CSV export
        report = self.client.get(reverse("admin-report-summary"))
        self.assertEqual(report.status_code, status.HTTP_200_OK)
        self.assertEqual(report.data["approved_listings"], 1)
        self.assertEqual(report.data["bookings_count"], 1)

        csv_resp = self.client.get(reverse("export-bookings-csv"))
        self.assertEqual(csv_resp.status_code, status.HTTP_200_OK)
        self.assertIn("text/csv", csv_resp["Content-Type"])
        self.assertIn(self.completed_booking.booking_reference, csv_resp.content.decode("utf-8"))
