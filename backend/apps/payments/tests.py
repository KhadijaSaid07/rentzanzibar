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
from apps.payments.models import Payment, SecurityDeposit
from apps.providers.models import ProviderProfile


class PaymentDepositCommissionTests(APITestCase):
    def setUp(self):
        call_command("seed_zanzibar_reference_data")

        self.admin = User.objects.create_user(
            email="payadmin@rentzanzibar.test",
            password="StrongPassword123!",
            first_name="Pay",
            last_name="Admin",
            role=User.Role.ADMIN,
            is_staff=True,
        )
        self.owner = User.objects.create_user(
            email="payowner@rentzanzibar.test",
            password="StrongPassword123!",
            first_name="Pay",
            last_name="Owner",
            role=User.Role.PROVIDER,
            is_verified=True,
        )
        self.customer = User.objects.create_user(
            email="paycust@rentzanzibar.test",
            password="StrongPassword123!",
            first_name="Pay",
            last_name="Customer",
            role=User.Role.CUSTOMER,
        )

        unguja = Island.objects.get(name="Unguja")
        region = Region.objects.get(name="Mjini Magharibi")
        district = District.objects.get(name="Mjini")
        self.provider = ProviderProfile.objects.create(
            user=self.owner,
            provider_type=ProviderProfile.ProviderType.BUSINESS,
            display_name="Demo Fleet",
            business_name="Demo Fleet Ltd",
            contact_phone="+255675788310",
            contact_email="payowner@rentzanzibar.test",
            island=unguja,
            region=region,
            district=district,
            verification_status=ProviderProfile.VerificationStatus.APPROVED,
        )
        vehicles = RentalCategory.objects.get(name="Vehicles")
        car_type = AssetType.objects.get(category=vehicles, name="Car")
        self.car = Asset.objects.create(
            provider=self.provider,
            category=vehicles,
            asset_type=car_type,
            title="Demo Sedan",
            description="Sedan",
            island=unguja,
            region=region,
            district=district,
            price_amount="100000.00",
            currency="TZS",
            pricing_period=Asset.PricingPeriod.DAILY,
            security_deposit="200000.00",
            total_quantity=1,
            available_quantity=1,
            status=Asset.Status.APPROVED,
        )

        today = timezone.localdate()
        self.booking = Booking.objects.create(
            asset=self.car,
            provider=self.provider,
            customer=self.customer,
            start_date=today + timedelta(days=3),
            end_date=today + timedelta(days=4),
            quantity=1,
            currency="TZS",
            unit_price=Decimal("100000.00"),
            rental_days=2,
            rental_subtotal=Decimal("200000.00"),
            delivery_fee=Decimal("0.00"),
            security_deposit=Decimal("200000.00"),
            total_amount=Decimal("400000.00"),
            status=Booking.Status.AWAITING_PAYMENT,
        )

    def test_manual_payment_commission_deposit_separation_and_admin_verification(self):
        # Customer submits manual payment reference -> stays pending_verification
        self.client.force_authenticate(user=self.customer)
        pay_resp = self.client.post(
            reverse("payment-list"),
            {
                "booking": self.booking.id,
                "payment_method": "manual_mobile",
                "transaction_reference": "MPESA-ZN-990011",
            },
            format="json",
        )
        self.assertEqual(pay_resp.status_code, status.HTTP_201_CREATED)
        self.assertEqual(pay_resp.data["status"], Payment.Status.PENDING_VERIFICATION)
        # 10% commission on 200,000 rental_amount ONLY (= 20,000), NOT on 200,000 deposit
        self.assertEqual(pay_resp.data["commission_amount"], "20000.00")
        self.assertEqual(pay_resp.data["owner_earnings"], "180000.00")
        self.assertEqual(pay_resp.data["security_deposit_amount"], "200000.00")

        # Booking is NOT confirmed yet
        self.booking.refresh_from_db()
        self.assertEqual(self.booking.status, Booking.Status.PAYMENT_VERIFICATION)

        # Duplicate transaction reference is rejected
        dup_resp = self.client.post(
            reverse("payment-list"),
            {
                "booking": self.booking.id,
                "payment_method": "manual_mobile",
                "transaction_reference": "MPESA-ZN-990011",
            },
            format="json",
        )
        self.assertEqual(dup_resp.status_code, status.HTTP_400_BAD_REQUEST)

        # Customer cannot self-verify payment
        self_verify = self.client.post(
            reverse("payment-verify-payment", args=[pay_resp.data["id"]]),
            {"decision": "verify"},
            format="json",
        )
        self.assertEqual(self_verify.status_code, status.HTTP_403_FORBIDDEN)

        # Admin verifies payment -> Booking confirmed + SecurityDeposit held separately
        self.client.force_authenticate(user=self.admin)
        verify_resp = self.client.post(
            reverse("payment-verify-payment", args=[pay_resp.data["id"]]),
            {"decision": "verify", "verification_note": "Confirmed on M-Pesa statement."},
            format="json",
        )
        self.assertEqual(verify_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(verify_resp.data["status"], Payment.Status.VERIFIED)

        self.booking.refresh_from_db()
        self.assertEqual(self.booking.status, Booking.Status.CONFIRMED)
        deposit = SecurityDeposit.objects.get(booking=self.booking)
        self.assertEqual(deposit.held_amount, Decimal("200000.00"))
        self.assertEqual(deposit.status, SecurityDeposit.Status.HELD)
