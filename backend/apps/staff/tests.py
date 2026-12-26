from datetime import timedelta
from decimal import Decimal

from django.core.management import call_command
from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from apps.accounts.models import User
from apps.bookings.models import AvailabilityBlock
from apps.categories.models import AssetType, RentalCategory
from apps.listings.models import Asset
from apps.locations.models import District, Island, Region
from apps.providers.models import ProviderProfile


class OwnerStaffAndFinancialTests(APITestCase):
    def setUp(self):
        call_command("seed_zanzibar_reference_data")

        self.owner = User.objects.create_user(
            email="bizowner@rentzanzibar.test",
            password="StrongPassword123!",
            first_name="Owner",
            last_name="One",
            role=User.Role.PROVIDER,
            is_verified=True,
        )
        self.other_owner = User.objects.create_user(
            email="otherowner@rentzanzibar.test",
            password="StrongPassword123!",
            first_name="Other",
            last_name="Owner",
            role=User.Role.PROVIDER,
            is_verified=True,
        )

        unguja = Island.objects.get(name="Unguja")
        region = Region.objects.get(name="Mjini Magharibi")
        district = District.objects.get(name="Mjini")

        self.provider = ProviderProfile.objects.create(
            user=self.owner,
            provider_type=ProviderProfile.ProviderType.BUSINESS,
            display_name="Stone Town Equipment",
            business_name="Stone Town Equipment Ltd",
            contact_phone="+255675788310",
            contact_email="bizowner@rentzanzibar.test",
            island=unguja,
            region=region,
            district=district,
            verification_status=ProviderProfile.VerificationStatus.APPROVED,
        )
        self.other_provider = ProviderProfile.objects.create(
            user=self.other_owner,
            provider_type=ProviderProfile.ProviderType.INDIVIDUAL,
            display_name="Other Provider",
            contact_phone="+255777000222",
            contact_email="otherowner@rentzanzibar.test",
            island=unguja,
            region=region,
            district=district,
            verification_status=ProviderProfile.VerificationStatus.APPROVED,
        )

        cat = RentalCategory.objects.get(name="Construction Equipment and Tools")
        gen_type = AssetType.objects.get(category=cat, name="Generator")
        self.generator = Asset.objects.create(
            provider=self.provider,
            category=cat,
            asset_type=gen_type,
            title="Demo 20kVA Generator",
            description="Silent diesel generator.",
            island=unguja,
            region=region,
            district=district,
            price_amount="80000.00",
            currency="TZS",
            pricing_period=Asset.PricingPeriod.DAILY,
            total_quantity=1,
            available_quantity=1,
            status=Asset.Status.APPROVED,
        )

    def test_staff_creation_permissions_maintenance_block_and_summary(self):
        # Owner creates a staff member with maintenance permission only (no expense permission)
        self.client.force_authenticate(user=self.owner)
        staff_resp = self.client.post(
            reverse("business-staff-list"),
            {
                "email": "staff1@rentzanzibar.test",
                "first_name": "Ali",
                "last_name": "Juma",
                "password": "StrongPassword123!",
                "job_title": "Technician",
                "can_manage_maintenance": True,
                "can_record_expenses": False,
            },
            format="json",
        )
        self.assertEqual(staff_resp.status_code, status.HTTP_201_CREATED)

        staff_user = User.objects.get(email="staff1@rentzanzibar.test")
        self.assertEqual(staff_user.role, User.Role.STAFF)

        # Staff can record maintenance (auto-creates AvailabilityBlock)
        today = timezone.localdate()
        self.client.force_authenticate(user=staff_user)
        maint_resp = self.client.post(
            reverse("maintenance-list"),
            {
                "asset": self.generator.id,
                "title": "Oil & Filter Service",
                "start_date": (today + timedelta(days=2)).isoformat(),
                "end_date": (today + timedelta(days=3)).isoformat(),
                "cost_amount": "50000.00",
            },
            format="json",
        )
        self.assertEqual(maint_resp.status_code, status.HTTP_201_CREATED)
        self.assertEqual(
            AvailabilityBlock.objects.filter(
                asset=self.generator, block_type=AvailabilityBlock.BlockType.MAINTENANCE
            ).count(),
            1,
        )

        # Staff CANNOT record expenses (permission is False)
        exp_blocked = self.client.post(
            reverse("expense-list"),
            {
                "title": "Fuel",
                "category": "fuel",
                "amount": "20000.00",
                "expense_date": today.isoformat(),
            },
            format="json",
        )
        self.assertEqual(exp_blocked.status_code, status.HTTP_403_FORBIDDEN)

        # Owner records expense and checks real financial summary
        self.client.force_authenticate(user=self.owner)
        exp_ok = self.client.post(
            reverse("expense-list"),
            {
                "asset": self.generator.id,
                "title": "Diesel Fuel",
                "category": "fuel",
                "amount": "30000.00",
                "expense_date": today.isoformat(),
            },
            format="json",
        )
        self.assertEqual(exp_ok.status_code, status.HTTP_201_CREATED)

        summary_resp = self.client.get(reverse("owner-summary"))
        self.assertEqual(summary_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(summary_resp.data["total_assets"], 1)
        self.assertEqual(summary_resp.data["approved_listings"], 1)
        self.assertEqual(Decimal(summary_resp.data["maintenance_costs"]), Decimal("50000.00"))
        self.assertEqual(Decimal(summary_resp.data["total_expenses"]), Decimal("30000.00"))
        self.assertEqual(
            Decimal(summary_resp.data["estimated_net_profit"]), Decimal("-80000.00")
        )

        # Another provider cannot see this owner's staff or maintenance
        self.client.force_authenticate(user=self.other_owner)
        other_staff = self.client.get(reverse("business-staff-list"))
        self.assertEqual(other_staff.data["count"], 0)
        other_maint = self.client.get(reverse("maintenance-list"))
        self.assertEqual(other_maint.data["count"], 0)
