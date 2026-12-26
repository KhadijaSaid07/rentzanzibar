import tempfile

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from apps.accounts.models import User
from apps.locations.models import District, Island, Region, Shehia
from apps.providers.models import ProviderProfile, VerificationRequest


@override_settings(MEDIA_ROOT=tempfile.mkdtemp())
class ProviderVerificationTests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_user(
            email="provadmin@rentzanzibar.test",
            password="StrongPassword123!",
            first_name="Prov",
            last_name="Admin",
            role=User.Role.ADMIN,
            is_staff=True,
        )
        self.applicant = User.objects.create_user(
            email="applicant@rentzanzibar.test",
            password="StrongPassword123!",
            first_name="Salum",
            last_name="Omar",
            role=User.Role.CUSTOMER,
        )
        self.other_user = User.objects.create_user(
            email="other@rentzanzibar.test",
            password="StrongPassword123!",
            first_name="Fatma",
            last_name="Said",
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

        self.valid_business_payload = {
            "provider_type": "business",
            "display_name": "Stone Town Mobility Demo",
            "business_name": "Stone Town Mobility Ltd",
            "business_registration_number": "ZBR-DEMO-001",
            "contact_phone": "+255777000111",
            "contact_email": "demo@stonetown.test",
            "description": "Demo vehicle and equipment rental provider.",
            "island": self.unguja.id,
            "region": self.mjini_magharibi.id,
            "district": self.mjini.id,
            "shehia": self.shangani.id,
            "street_address": "Private Plot 42, Shangani",
            "submission_notes": "Initial verification submission.",
        }

    def test_business_provider_requires_business_name_and_matching_location(self):
        self.client.force_authenticate(user=self.applicant)

        # Missing business_name
        missing_name = {**self.valid_business_payload, "business_name": ""}
        resp1 = self.client.post(reverse("provider-apply"), missing_name, format="json")
        self.assertEqual(resp1.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("business_name", resp1.data)

        # Mismatched region (Pemba region under Unguja island)
        bad_loc = {**self.valid_business_payload, "region": self.kusini_pemba.id}
        resp2 = self.client.post(reverse("provider-apply"), bad_loc, format="json")
        self.assertEqual(resp2.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("region", resp2.data)

    def test_full_verification_workflow_correction_resubmit_and_approval(self):
        # 1. Applicant submits provider application
        self.client.force_authenticate(user=self.applicant)
        apply_resp = self.client.post(
            reverse("provider-apply"), self.valid_business_payload, format="json"
        )
        self.assertEqual(apply_resp.status_code, status.HTTP_201_CREATED)
        self.assertEqual(apply_resp.data["verification_status"], "pending")

        # Pending provider must NOT appear in public directory
        self.client.force_authenticate(user=None)
        public_before = self.client.get(reverse("public-provider-list"))
        self.assertEqual(public_before.data["count"], 0)

        # 2. Applicant uploads valid PDF document; invalid extension rejected
        self.client.force_authenticate(user=self.applicant)
        bad_file = SimpleUploadedFile("script.exe", b"not allowed", content_type="application/octet-stream")
        bad_doc_resp = self.client.post(
            reverse("provider-document-list"),
            {"document_type": "business_license", "file": bad_file},
            format="multipart",
        )
        self.assertEqual(bad_doc_resp.status_code, status.HTTP_400_BAD_REQUEST)

        good_file = SimpleUploadedFile("license.pdf", b"%PDF-1.4 demo", content_type="application/pdf")
        good_doc_resp = self.client.post(
            reverse("provider-document-list"),
            {"document_type": "business_license", "document_number": "BL-123", "file": good_file},
            format="multipart",
        )
        self.assertEqual(good_doc_resp.status_code, status.HTTP_201_CREATED)
        doc_id = good_doc_resp.data["id"]

        # Another customer must NOT see or access someone else's private documents
        self.client.force_authenticate(user=self.other_user)
        other_list = self.client.get(reverse("provider-document-list"))
        self.assertEqual(other_list.data["count"], 0)
        other_detail = self.client.get(reverse("provider-document-detail", args=[doc_id]))
        self.assertEqual(other_detail.status_code, status.HTTP_404_NOT_FOUND)

        # 3. Admin requests corrections (reason required)
        self.client.force_authenticate(user=self.admin)
        req = VerificationRequest.objects.get(provider__user=self.applicant)
        decision_url = reverse("admin-provider-verification-decision", args=[req.id])

        no_reason = self.client.post(
            decision_url, {"decision": "correction_required"}, format="json"
        )
        self.assertEqual(no_reason.status_code, status.HTTP_400_BAD_REQUEST)

        corr_resp = self.client.post(
            decision_url,
            {
                "decision": "correction_required",
                "decision_reason": "Please upload a clearer copy of your Zanzibar ID.",
            },
            format="json",
        )
        self.assertEqual(corr_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(corr_resp.data["status"], "correction_required")

        # 4. Applicant resubmits
        self.client.force_authenticate(user=self.applicant)
        resubmit_resp = self.client.post(
            reverse("provider-resubmit"),
            {"submission_notes": "Uploaded clearer ZanID document."},
            format="json",
        )
        self.assertEqual(resubmit_resp.status_code, status.HTTP_201_CREATED)
        new_req_id = resubmit_resp.data["id"]

        # 5. Admin approves the new request
        self.client.force_authenticate(user=self.admin)
        approve_resp = self.client.post(
            reverse("admin-provider-verification-decision", args=[new_req_id]),
            {"decision": "approved", "decision_reason": "All documents verified."},
            format="json",
        )
        self.assertEqual(approve_resp.status_code, status.HTTP_200_OK)

        # Applicant role upgraded to provider and now visible publicly (without private fields)
        self.applicant.refresh_from_db()
        self.assertEqual(self.applicant.role, User.Role.PROVIDER)
        self.assertTrue(self.applicant.is_verified)

        self.client.force_authenticate(user=None)
        public_after = self.client.get(reverse("public-provider-list"))
        self.assertEqual(public_after.data["count"], 1)
        public_item = public_after.data["results"][0]
        self.assertEqual(public_item["display_name"], "Stone Town Mobility Demo")
        self.assertNotIn("street_address", public_item)
        self.assertNotIn("business_registration_number", public_item)
        self.assertNotIn("verification_documents", public_item)

        # 6. Admin can suspend provider, hiding them from public list
        self.client.force_authenticate(user=self.admin)
        profile = ProviderProfile.objects.get(user=self.applicant)
        suspend_resp = self.client.post(
            reverse("admin-provider-profile-suspend", args=[profile.id]),
            {"reason": "Temporary compliance review."},
            format="json",
        )
        self.assertEqual(suspend_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(suspend_resp.data["verification_status"], "suspended")

        self.client.force_authenticate(user=None)
        public_suspended = self.client.get(reverse("public-provider-list"))
        self.assertEqual(public_suspended.data["count"], 0)

    def test_non_admin_cannot_access_admin_verification_endpoints(self):
        self.client.force_authenticate(user=self.applicant)
        resp = self.client.get(reverse("admin-provider-verification-list"))
        self.assertEqual(resp.status_code, status.HTTP_403_FORBIDDEN)
