from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from apps.accounts.models import User
from apps.audit_logs.models import ActivityLog
from apps.notifications.models import Notification


class NotificationsAndAuditLogsTests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_user(
            email="notifadmin@rentzanzibar.test",
            password="StrongPassword123!",
            first_name="Notif",
            last_name="Admin",
            role=User.Role.ADMIN,
            is_staff=True,
        )

    def test_public_contact_notifies_admin_logs_activity_and_supports_clear(self):
        # Public visitor submits contact message
        resp = self.client.post(
            reverse("public-contact"),
            {
                "full_name": "Khamis Juma",
                "email": "khamis@example.com",
                "phone_number": "+255 675788310",
                "subject": "Question about villa rental",
                "message": "Please advise on long-term rentals in Unguja.",
            },
            format="json",
        )
        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)
        self.assertEqual(ActivityLog.objects.filter(action="contact_message_received").count(), 1)

        # Admin sees notification and can clear one, clear selected, or clear all
        self.client.force_authenticate(user=self.admin)
        Notification.objects.create(
            recipient=self.admin,
            category=Notification.Category.SYSTEM,
            title="Notice 2",
            message="Second test notice",
        )
        Notification.objects.create(
            recipient=self.admin,
            category=Notification.Category.SYSTEM,
            title="Notice 3",
            message="Third test notice",
        )

        list_resp = self.client.get(reverse("notification-list"))
        self.assertEqual(list_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(list_resp.data["count"], 3)
        ids = [item["id"] for item in list_resp.data["results"]]

        # Clear single notification
        del_one = self.client.delete(reverse("notification-detail", args=[ids[0]]))
        self.assertEqual(del_one.status_code, status.HTTP_204_NO_CONTENT)

        # Clear selected notifications
        del_sel = self.client.post(
            reverse("notification-clear-selected"),
            {"ids": [ids[1]]},
            format="json",
        )
        self.assertEqual(del_sel.status_code, status.HTTP_200_OK)
        self.assertEqual(del_sel.data["deleted"], 1)

        # Clear all remaining
        del_all = self.client.post(reverse("notification-clear-all"))
        self.assertEqual(del_all.status_code, status.HTTP_200_OK)
        self.assertEqual(Notification.objects.filter(recipient=self.admin).count(), 0)

        # Audit log date filter works (day/week/month/year)
        logs_resp = self.client.get(reverse("audit-log-list"), {"period": "day"})
        self.assertEqual(logs_resp.status_code, status.HTTP_200_OK)
        self.assertGreaterEqual(logs_resp.data["count"], 1)
