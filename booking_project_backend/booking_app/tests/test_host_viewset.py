from datetime import date, timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from booking_app.models import Booking, Property

User = get_user_model()


def _create_property(host, title, property_status="published", price=Decimal("150.00")):
    """Helper to create a Property with sensible defaults for host tests."""
    return Property.objects.create(
        host=host,
        title=title,
        description=f"Description for {title}.",
        property_type="house",
        address="123 Maple Street",
        city="Banff",
        state_province="Alberta",
        postal_code="T1L1K2",
        country="Canada",
        bedrooms=2,
        bathrooms=Decimal("1.5"),
        max_guests=4,
        price_per_night=price,
        status=property_status,
    )


class HostPropertiesActionTests(APITestCase):
    """Happy-path and unhappy-path tests for GET /api/v1/properties/host_properties/."""

    @classmethod
    def setUpTestData(cls):
        cls.url = reverse("property-host-properties")

        cls.host = User.objects.create_user(
            username="primary_host",
            email="primary_host@example.com",
            password="testpassword123",
            role=User.ROLE_HOST,
        )
        cls.other_host = User.objects.create_user(
            username="other_host",
            email="other_host@example.com",
            password="testpassword123",
            role=User.ROLE_HOST,
        )
        cls.empty_host = User.objects.create_user(
            username="empty_host",
            email="empty_host@example.com",
            password="testpassword123",
            role=User.ROLE_HOST,
        )
        cls.guest = User.objects.create_user(
            username="regular_guest",
            email="regular_guest@example.com",
            password="testpassword123",
            role=User.ROLE_GUEST,
        )
        cls.admin_user = User.objects.create_user(
            username="admin_user",
            email="admin_user@example.com",
            password="testpassword123",
            role=User.ROLE_ADMIN,
        )

        # Primary host owns one listing of each status
        cls.published_prop = _create_property(cls.host, "Published Cabin", "published")
        cls.draft_prop = _create_property(cls.host, "Draft Loft", "draft")
        cls.paused_prop = _create_property(cls.host, "Paused Cottage", "paused")
        cls.archived_prop = _create_property(cls.host, "Archived Villa", "archived")

        # Another host's listings must never appear in cls.host's results
        cls.other_host_prop = _create_property(
            cls.other_host, "Other Host Retreat", "published"
        )

    def _result_ids(self, response):
        return {item["id"] for item in response.data["results"]}

    # ------------------------------------------------------------------
    # Happy path tests
    # ------------------------------------------------------------------

    def test_authenticated_host_gets_all_own_properties_across_all_statuses(self):
        self.client.force_authenticate(user=self.host)

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 4)
        self.assertEqual(
            self._result_ids(response),
            {
                self.published_prop.id,
                self.draft_prop.id,
                self.paused_prop.id,
                self.archived_prop.id,
            },
        )
        # Verify ReadOnlyPropertySerializer nests host info and excludes other_host
        for item in response.data["results"]:
            self.assertEqual(item["host"]["id"], self.host.id)
            self.assertIn("amenities", item)
            self.assertIn("photos", item)

    def test_host_properties_can_be_filtered_by_status(self):
        self.client.force_authenticate(user=self.host)
        cases = [
            ("published", {self.published_prop.id}),
            ("draft", {self.draft_prop.id}),
            ("paused", {self.paused_prop.id}),
            ("archived", {self.archived_prop.id}),
        ]

        for prop_status, expected_ids in cases:
            with self.subTest(status=prop_status):
                response = self.client.get(self.url, {"status": prop_status})
                self.assertEqual(response.status_code, status.HTTP_200_OK)
                self.assertEqual(response.data["count"], 1)
                self.assertEqual(self._result_ids(response), expected_ids)

    def test_host_properties_is_paginated_at_ten_per_page(self):
        # Add 8 more listings so self.host has 12 total (4 from setUpTestData + 8)
        for index in range(8):
            _create_property(self.host, f"Extra Listing {index}", "published")

        self.client.force_authenticate(user=self.host)

        page_1 = self.client.get(self.url)
        self.assertEqual(page_1.status_code, status.HTTP_200_OK)
        self.assertEqual(page_1.data["count"], 12)
        self.assertEqual(len(page_1.data["results"]), 10)
        self.assertIsNotNone(page_1.data["next"])
        self.assertIsNone(page_1.data["previous"])

        page_2 = self.client.get(self.url, {"page": 2})
        self.assertEqual(page_2.status_code, status.HTTP_200_OK)
        self.assertEqual(page_2.data["count"], 12)
        self.assertEqual(len(page_2.data["results"]), 2)
        self.assertIsNone(page_2.data["next"])
        self.assertIsNotNone(page_2.data["previous"])

    def test_host_with_no_properties_receives_empty_paginated_list(self):
        self.client.force_authenticate(user=self.empty_host)

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 0)
        self.assertEqual(response.data["results"], [])

    # ------------------------------------------------------------------
    # Unhappy path tests
    # ------------------------------------------------------------------

    def test_unauthenticated_user_cannot_access_host_properties(self):
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_non_host_users_cannot_access_host_properties(self):
        for user in (self.guest, self.admin_user):
            with self.subTest(role=user.role):
                self.client.force_authenticate(user=user)
                response = self.client.get(self.url)
                self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_invalid_status_filter_returns_bad_request(self):
        self.client.force_authenticate(user=self.host)

        response = self.client.get(self.url, {"status": "nonexistent"})

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("status", response.data)

    def test_host_query_param_cannot_leak_another_hosts_properties(self):
        self.client.force_authenticate(user=self.host)

        response = self.client.get(self.url, {"host": self.other_host.id})

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 0)
        self.assertEqual(response.data["results"], [])

    def test_out_of_range_page_returns_not_found(self):
        self.client.force_authenticate(user=self.host)

        response = self.client.get(self.url, {"page": 99})

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_disallowed_http_method_returns_method_not_allowed(self):
        self.client.force_authenticate(user=self.host)

        response = self.client.post(self.url, {}, format="json")

        self.assertEqual(response.status_code, status.HTTP_405_METHOD_NOT_ALLOWED)


class HostStatsActionTests(APITestCase):
    """Happy-path and unhappy-path tests for GET /api/v1/properties/host_stats/."""

    @classmethod
    def setUpTestData(cls):
        cls.url = reverse("property-host-stats")

        cls.host = User.objects.create_user(
            username="stats_host",
            email="stats_host@example.com",
            password="testpassword123",
            role=User.ROLE_HOST,
        )
        cls.other_host = User.objects.create_user(
            username="stats_other_host",
            email="stats_other_host@example.com",
            password="testpassword123",
            role=User.ROLE_HOST,
        )
        cls.no_recent_bookings_host = User.objects.create_user(
            username="quiet_host",
            email="quiet_host@example.com",
            password="testpassword123",
            role=User.ROLE_HOST,
        )
        cls.empty_host = User.objects.create_user(
            username="stats_empty_host",
            email="stats_empty_host@example.com",
            password="testpassword123",
            role=User.ROLE_HOST,
        )
        cls.guest = User.objects.create_user(
            username="stats_guest",
            email="stats_guest@example.com",
            password="testpassword123",
            role=User.ROLE_GUEST,
        )
        cls.admin_user = User.objects.create_user(
            username="stats_admin",
            email="stats_admin@example.com",
            password="testpassword123",
            role=User.ROLE_ADMIN,
        )

        # Primary host has 3 listings across multiple statuses
        cls.prop_1 = _create_property(
            cls.host, "Stats Cabin 1", "published", price=Decimal("100.00")
        )
        cls.prop_2 = _create_property(
            cls.host, "Stats Loft 2", "published", price=Decimal("250.00")
        )
        cls.prop_3 = _create_property(
            cls.host, "Stats Draft 3", "draft", price=Decimal("180.00")
        )

        # Other host has 1 listing
        cls.other_prop = _create_property(
            cls.other_host, "Other Host Condo", "published", price=Decimal("500.00")
        )

        # Quiet host has 2 listings and only an old booking (>30 days ago)
        cls.quiet_prop_1 = _create_property(
            cls.no_recent_bookings_host, "Quiet Cottage 1", "published"
        )
        cls.quiet_prop_2 = _create_property(
            cls.no_recent_bookings_host, "Quiet Cottage 2", "paused"
        )

        now = timezone.now()

        # Recent bookings on cls.host's properties (within last 30 days)
        # 3 nights * $100.00 = $300.00
        Booking.objects.create(
            property=cls.prop_1,
            guest=cls.guest,
            check_in_date=date(2027, 5, 1),
            check_out_date=date(2027, 5, 4),
            num_guests=2,
            status="confirmed",
            created_at=now - timedelta(days=5),
        )
        # 2 nights * $250.00 = $500.00
        Booking.objects.create(
            property=cls.prop_2,
            guest=cls.guest,
            check_in_date=date(2027, 6, 1),
            check_out_date=date(2027, 6, 3),
            num_guests=2,
            status="pending",
            created_at=now - timedelta(days=20),
        )

        # Old booking on cls.host's property (>30 days ago) -> must be excluded
        Booking.objects.create(
            property=cls.prop_1,
            guest=cls.guest,
            check_in_date=date(2027, 4, 1),
            check_out_date=date(2027, 4, 5),
            num_guests=2,
            status="confirmed",
            created_at=now - timedelta(days=35),
        )

        # Recent booking on other_host's property -> must be excluded from cls.host
        Booking.objects.create(
            property=cls.other_prop,
            guest=cls.guest,
            check_in_date=date(2027, 7, 1),
            check_out_date=date(2027, 7, 4),
            num_guests=2,
            status="confirmed",
            created_at=now - timedelta(days=2),
        )

        # Old booking on quiet_host's property (>30 days ago)
        Booking.objects.create(
            property=cls.quiet_prop_1,
            guest=cls.guest,
            check_in_date=date(2027, 3, 1),
            check_out_date=date(2027, 3, 3),
            num_guests=2,
            status="completed",
            created_at=now - timedelta(days=45),
        )

    # ------------------------------------------------------------------
    # Happy path tests
    # ------------------------------------------------------------------

    def test_authenticated_host_gets_accurate_stats_excluding_old_and_other_hosts(self):
        self.client.force_authenticate(user=self.host)

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["total_listings"], 3)
        self.assertEqual(response.data["bookings_last_30_days"], 2)
        self.assertEqual(
            Decimal(str(response.data["earnings_last_30_days"])),
            Decimal("800.00"),
        )

    def test_other_host_stats_are_isolated_to_their_own_properties(self):
        self.client.force_authenticate(user=self.other_host)

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["total_listings"], 1)
        self.assertEqual(response.data["bookings_last_30_days"], 1)
        self.assertEqual(
            Decimal(str(response.data["earnings_last_30_days"])),
            Decimal("1500.00"),
        )

    def test_host_with_listings_but_no_recent_bookings_returns_zero_bookings_and_earnings(
        self,
    ):
        self.client.force_authenticate(user=self.no_recent_bookings_host)

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["total_listings"], 2)
        self.assertEqual(response.data["bookings_last_30_days"], 0)
        self.assertEqual(
            Decimal(str(response.data["earnings_last_30_days"])),
            Decimal("0.00"),
        )

    def test_host_with_no_listings_or_bookings_returns_all_zeros(self):
        self.client.force_authenticate(user=self.empty_host)

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["total_listings"], 0)
        self.assertEqual(response.data["bookings_last_30_days"], 0)
        self.assertEqual(str(response.data["earnings_last_30_days"]), "0.00")

    def test_host_stats_excludes_cancelled_recent_bookings(self):
        Booking.objects.create(
            property=self.prop_1,
            guest=self.guest,
            check_in_date=date(2027, 8, 1),
            check_out_date=date(2027, 8, 5),
            num_guests=2,
            status="cancelled",
            created_at=timezone.now() - timedelta(days=3),
        )
        self.client.force_authenticate(user=self.host)

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["bookings_last_30_days"], 2)
        self.assertEqual(
            Decimal(str(response.data["earnings_last_30_days"])),
            Decimal("800.00"),
        )

    # ------------------------------------------------------------------
    # Unhappy path tests
    # ------------------------------------------------------------------

    def test_unauthenticated_user_cannot_access_host_stats(self):
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_non_host_users_cannot_access_host_stats(self):
        for user in (self.guest, self.admin_user):
            with self.subTest(role=user.role):
                self.client.force_authenticate(user=user)
                response = self.client.get(self.url)
                self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_disallowed_http_method_returns_method_not_allowed(self):
        self.client.force_authenticate(user=self.host)

        response = self.client.post(self.url, {}, format="json")

        self.assertEqual(response.status_code, status.HTTP_405_METHOD_NOT_ALLOWED)
