from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from .models import CustomerProfile, User


class AuthenticationAndRolesTests(APITestCase):
    def setUp(self):
        self.register_url = reverse("auth-register")
        self.login_url = reverse("auth-login")
        self.refresh_url = reverse("auth-token-refresh")
        self.logout_url = reverse("auth-logout")
        self.me_url = reverse("auth-me")
        self.change_password_url = reverse("auth-change-password")
        self.users_list_url = reverse("user-list")
        self.create_admin_url = reverse("user-create-admin")

        self.super_admin = User.objects.create_superuser(
            email="superadmin@rentzanzibar.test",
            password="StrongPassword123!",
            first_name="Super",
            last_name="Admin",
        )
        self.admin_user = User.objects.create_user(
            email="admin@rentzanzibar.test",
            password="StrongPassword123!",
            first_name="Platform",
            last_name="Admin",
            role=User.Role.ADMIN,
            is_staff=True,
        )
        self.customer = User.objects.create_user(
            email="customer@rentzanzibar.test",
            password="StrongPassword123!",
            first_name="Amina",
            last_name="Hassan",
            role=User.Role.CUSTOMER,
        )
        CustomerProfile.objects.create(user=self.customer)

    def authenticate(self, email, password="StrongPassword123!"):
        response = self.client.post(
            self.login_url,
            {"email": email, "password": password},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {response.data['access']}")
        return response.data

    def test_public_registration_creates_customer_and_profile(self):
        payload = {
            "email": "NewUser@RentZanzibar.test",
            "first_name": "Juma",
            "last_name": "Ali",
            "phone_number": "+255777000001",
            "preferred_language": "sw",
            "password": "StrongPassword123!",
            "confirm_password": "StrongPassword123!",
        }
        response = self.client.post(self.register_url, payload, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)

        created = User.objects.get(email="newuser@rentzanzibar.test")
        self.assertEqual(created.role, User.Role.CUSTOMER)
        self.assertTrue(CustomerProfile.objects.filter(user=created).exists())

    def test_duplicate_email_registration_fails(self):
        payload = {
            "email": "customer@rentzanzibar.test",
            "first_name": "Amina",
            "last_name": "Duplicate",
            "password": "StrongPassword123!",
            "confirm_password": "StrongPassword123!",
        }
        response = self.client.post(self.register_url, payload, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("email", response.data)

    def test_password_mismatch_registration_fails(self):
        payload = {
            "email": "mismatch@rentzanzibar.test",
            "first_name": "Test",
            "last_name": "User",
            "password": "StrongPassword123!",
            "confirm_password": "DifferentPassword123!",
        }
        response = self.client.post(self.register_url, payload, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("confirm_password", response.data)

    def test_login_with_wrong_password_fails(self):
        response = self.client.post(
            self.login_url,
            {"email": "customer@rentzanzibar.test", "password": "WrongPassword!"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_me_requires_authentication_and_supports_profile_update(self):
        unauth_response = self.client.get(self.me_url)
        self.assertEqual(unauth_response.status_code, status.HTTP_401_UNAUTHORIZED)

        self.authenticate("customer@rentzanzibar.test")
        get_response = self.client.get(self.me_url)
        self.assertEqual(get_response.status_code, status.HTTP_200_OK)
        self.assertEqual(get_response.data["email"], "customer@rentzanzibar.test")

        patch_response = self.client.patch(
            self.me_url,
            {"preferred_language": "ar", "address": "Stone Town, Unguja"},
            format="json",
        )
        self.assertEqual(patch_response.status_code, status.HTTP_200_OK)
        self.assertEqual(patch_response.data["preferred_language"], "ar")
        self.assertEqual(
            patch_response.data["customer_profile"]["address"],
            "Stone Town, Unguja",
        )

    def test_change_password_and_login_with_new_password(self):
        self.authenticate("customer@rentzanzibar.test")

        bad_response = self.client.post(
            self.change_password_url,
            {
                "current_password": "WrongOldPassword!",
                "new_password": "BrandNewPassword123!",
                "confirm_new_password": "BrandNewPassword123!",
            },
            format="json",
        )
        self.assertEqual(bad_response.status_code, status.HTTP_400_BAD_REQUEST)

        ok_response = self.client.post(
            self.change_password_url,
            {
                "current_password": "StrongPassword123!",
                "new_password": "BrandNewPassword123!",
                "confirm_new_password": "BrandNewPassword123!",
            },
            format="json",
        )
        self.assertEqual(ok_response.status_code, status.HTTP_200_OK)

        self.client.credentials()
        self.authenticate("customer@rentzanzibar.test", "BrandNewPassword123!")

    def test_logout_blacklists_refresh_token(self):
        tokens = self.authenticate("customer@rentzanzibar.test")
        logout_response = self.client.post(
            self.logout_url,
            {"refresh": tokens["refresh"]},
            format="json",
        )
        self.assertEqual(logout_response.status_code, status.HTTP_200_OK)

        # Attempting to refresh with the blacklisted token must fail
        refresh_response = self.client.post(
            self.refresh_url,
            {"refresh": tokens["refresh"]},
            format="json",
        )
        self.assertEqual(refresh_response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_role_permissions_on_user_management(self):
        # Customer cannot access /api/v1/users/
        self.authenticate("customer@rentzanzibar.test")
        customer_resp = self.client.get(self.users_list_url)
        self.assertEqual(customer_resp.status_code, status.HTTP_403_FORBIDDEN)

        # Admin can list users but cannot create another admin or elevate roles to admin
        self.authenticate("admin@rentzanzibar.test")
        admin_list_resp = self.client.get(self.users_list_url)
        self.assertEqual(admin_list_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(admin_list_resp.data["count"], 3)

        admin_create_resp = self.client.post(
            self.create_admin_url,
            {
                "email": "newadmin@rentzanzibar.test",
                "first_name": "Blocked",
                "last_name": "Admin",
                "password": "StrongPassword123!",
            },
            format="json",
        )
        self.assertEqual(admin_create_resp.status_code, status.HTTP_403_FORBIDDEN)

        elevate_resp = self.client.patch(
            reverse("user-detail", args=[self.customer.id]),
            {"role": User.Role.ADMIN},
            format="json",
        )
        self.assertEqual(elevate_resp.status_code, status.HTTP_400_BAD_REQUEST)

        # Super Admin can create an Admin account
        self.authenticate("superadmin@rentzanzibar.test")
        super_create_resp = self.client.post(
            self.create_admin_url,
            {
                "email": "newadmin@rentzanzibar.test",
                "first_name": "Zanzibar",
                "last_name": "Admin",
                "password": "StrongPassword123!",
            },
            format="json",
        )
        self.assertEqual(super_create_resp.status_code, status.HTTP_201_CREATED)
        self.assertEqual(super_create_resp.data["role"], User.Role.ADMIN)

    def test_provider_registration_requires_admin_approval_before_login(self):
        reg_resp = self.client.post(
            self.register_url,
            {
                "email": "pendingprovider@rentzanzibar.test",
                "first_name": "Amina",
                "last_name": "Hassan",
                "phone_number": "+255777888999",
                "account_type": "provider",
                "password": "StrongPassword123!",
                "confirm_password": "StrongPassword123!",
            },
            format="json",
        )
        self.assertEqual(reg_resp.status_code, status.HTTP_201_CREATED)
        self.assertTrue(reg_resp.data["requires_approval"])
        self.assertNotIn("access", reg_resp.data)
        self.assertIn("approval", reg_resp.data["message"].lower())

        # Unapproved provider cannot sign in yet
        blocked_login = self.client.post(
            self.login_url,
            {
                "email": "pendingprovider@rentzanzibar.test",
                "password": "StrongPassword123!",
            },
            format="json",
        )
        self.assertEqual(blocked_login.status_code, status.HTTP_400_BAD_REQUEST)

        # Admin approves the provider
        provider_id = reg_resp.data["user"]["id"]
        self.authenticate("admin@rentzanzibar.test")
        approve_resp = self.client.patch(
            reverse("user-detail", args=[provider_id]),
            {"is_verified": True},
            format="json",
        )
        self.assertEqual(approve_resp.status_code, status.HTTP_200_OK)

        # Approved provider can now sign in cleanly
        self.client.credentials()
        ok_login = self.client.post(
            self.login_url,
            {
                "email": "pendingprovider@rentzanzibar.test",
                "password": "StrongPassword123!",
            },
            format="json",
        )
        self.assertEqual(ok_login.status_code, status.HTTP_200_OK)
        self.assertIn("access", ok_login.data)
