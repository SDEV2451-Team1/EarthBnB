from datetime import date
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from booking_app.models import Booking, Property
from booking_app.serializers import BookingSerializer

User = get_user_model()


class BookingViewSetTests(APITestCase):
    """Happy-path and unhappy-path API tests for /api/v1/bookings/."""

    @classmethod
    def setUpTestData(cls):
        cls.list_url = reverse("booking-list")

        cls.host = User.objects.create_user(
            username="booking_host",
            email="booking_host@example.com",
            password="testpassword123",
            role=User.ROLE_HOST,
        )
        cls.guest = User.objects.create_user(
            username="booking_guest",
            email="booking_guest@example.com",
            password="testpassword123",
            role=User.ROLE_GUEST,
        )
        cls.other_guest = User.objects.create_user(
            username="other_guest",
            email="other_guest@example.com",
            password="testpassword123",
            role=User.ROLE_GUEST,
        )

        cls.property_a = Property.objects.create(
            host=cls.host,
            title="Mountain View Cabin",
            description="Cozy timber cabin in the Rockies.",
            property_type="cottage",
            address="101 Alpine Way",
            city="Banff",
            state_province="Alberta",
            postal_code="T1L1K2",
            country="Canada",
            bedrooms=2,
            bathrooms=Decimal("1.5"),
            max_guests=4,
            price_per_night=Decimal("150.00"),
            status="published",
        )
        cls.property_b = Property.objects.create(
            host=cls.host,
            title="Downtown Skyline Loft",
            description="Modern apartment in the city center.",
            property_type="apartment",
            address="202 Main Street",
            city="Calgary",
            state_province="Alberta",
            postal_code="T2P1J9",
            country="Canada",
            bedrooms=1,
            bathrooms=Decimal("1.0"),
            max_guests=2,
            price_per_night=Decimal("200.00"),
            status="published",
        )

        # Existing confirmed booking on property_a (2027-07-10 to 2027-07-15)
        cls.confirmed_booking = Booking.objects.create(
            property=cls.property_a,
            guest=cls.other_guest,
            check_in_date=date(2027, 7, 10),
            check_out_date=date(2027, 7, 15),
            num_guests=2,
            status="confirmed",
        )
        # Existing pending booking on property_a (2027-08-01 to 2027-08-05)
        cls.pending_booking = Booking.objects.create(
            property=cls.property_a,
            guest=cls.other_guest,
            check_in_date=date(2027, 8, 1),
            check_out_date=date(2027, 8, 5),
            num_guests=2,
            status="pending",
        )
        # Existing cancelled booking on property_a (2027-09-01 to 2027-09-04)
        cls.cancelled_booking = Booking.objects.create(
            property=cls.property_a,
            guest=cls.other_guest,
            check_in_date=date(2027, 9, 1),
            check_out_date=date(2027, 9, 4),
            num_guests=2,
            status="cancelled",
        )
        # Existing completed booking on property_a (2027-09-10 to 2027-09-12)
        cls.completed_booking = Booking.objects.create(
            property=cls.property_a,
            guest=cls.other_guest,
            check_in_date=date(2027, 9, 10),
            check_out_date=date(2027, 9, 12),
            num_guests=2,
            status="completed",
        )
        # Existing booking owned by cls.guest for list/detail tests
        cls.guest_booking = Booking.objects.create(
            property=cls.property_b,
            guest=cls.guest,
            check_in_date=date(2027, 10, 1),
            check_out_date=date(2027, 10, 3),
            num_guests=2,
            status="confirmed",
        )

    def _detail_url(self, booking_id):
        return reverse("booking-detail", kwargs={"pk": booking_id})

    # ------------------------------------------------------------------
    # Happy path tests
    # ------------------------------------------------------------------

    def test_create_booking_with_valid_data_computes_pricing_and_assigns_guest(self):
        self.client.force_authenticate(user=self.guest)
        payload = {
            "property": self.property_a.id,
            "check_in_date": "2027-07-20",
            "check_out_date": "2027-07-24",
            "num_guests": 3,
        }

        response = self.client.post(self.list_url, payload, format="json")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["property"], self.property_a.id)
        self.assertEqual(response.data["guest"], self.guest.id)
        self.assertEqual(response.data["status"], "pending")
        self.assertEqual(response.data["num_guests"], 3)
        self.assertEqual(response.data["num_nights"], 4)
        self.assertEqual(Decimal(response.data["nightly_rate"]), Decimal("150.00"))
        self.assertEqual(Decimal(response.data["subtotal"]), Decimal("600.00"))
        self.assertEqual(Decimal(response.data["total_price"]), Decimal("600.00"))

        booking = Booking.objects.get(pk=response.data["id"])
        self.assertEqual(booking.guest, self.guest)
        self.assertEqual(booking.property, self.property_a)
        self.assertEqual(booking.total_price, Decimal("600.00"))

    def test_create_booking_at_exact_max_guests_limit_succeeds(self):
        self.client.force_authenticate(user=self.guest)
        payload = {
            "property": self.property_a.id,
            "check_in_date": "2027-07-25",
            "check_out_date": "2027-07-27",
            "num_guests": self.property_a.max_guests,
        }

        response = self.client.post(self.list_url, payload, format="json")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["num_guests"], self.property_a.max_guests)
        self.assertEqual(response.data["num_nights"], 2)
        self.assertEqual(Decimal(response.data["total_price"]), Decimal("300.00"))

    def test_create_booking_with_non_overlapping_dates_on_same_property_succeeds(self):
        self.client.force_authenticate(user=self.guest)
        # Confirmed booking is 2027-07-10 to 2027-07-15; 2027-07-16 to 2027-07-18 is free
        payload = {
            "property": self.property_a.id,
            "check_in_date": "2027-07-16",
            "check_out_date": "2027-07-18",
            "num_guests": 2,
        }

        response = self.client.post(self.list_url, payload, format="json")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["property"], self.property_a.id)

    def test_create_booking_same_dates_on_different_property_succeeds(self):
        self.client.force_authenticate(user=self.guest)
        # property_a is confirmed 2027-07-10 to 2027-07-15, but property_b is free
        payload = {
            "property": self.property_b.id,
            "check_in_date": "2027-07-10",
            "check_out_date": "2027-07-15",
            "num_guests": 2,
        }

        response = self.client.post(self.list_url, payload, format="json")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["property"], self.property_b.id)
        self.assertEqual(response.data["guest"], self.guest.id)
        self.assertEqual(response.data["num_nights"], 5)
        self.assertEqual(Decimal(response.data["nightly_rate"]), Decimal("200.00"))
        self.assertEqual(Decimal(response.data["total_price"]), Decimal("1000.00"))

        booking = Booking.objects.get(pk=response.data["id"])
        self.assertEqual(booking.property, self.property_b)
        self.assertEqual(booking.guest, self.guest)

    def test_create_booking_overlapping_cancelled_or_completed_booking_succeeds(self):
        self.client.force_authenticate(user=self.guest)
        cases = [
            ("cancelled", "2027-09-01", "2027-09-04"),
            ("completed", "2027-09-10", "2027-09-12"),
        ]

        for label, check_in, check_out in cases:
            with self.subTest(existing_status=label):
                payload = {
                    "property": self.property_a.id,
                    "check_in_date": check_in,
                    "check_out_date": check_out,
                    "num_guests": 2,
                }
                response = self.client.post(self.list_url, payload, format="json")
                self.assertEqual(response.status_code, status.HTTP_201_CREATED)

    def test_create_booking_ignores_spoofed_read_only_fields(self):
        self.client.force_authenticate(user=self.guest)
        payload = {
            "property": self.property_a.id,
            "guest": self.other_guest.id,
            "check_in_date": "2027-11-01",
            "check_out_date": "2027-11-04",
            "num_guests": 2,
            "status": "confirmed",
            "nightly_rate": "1.00",
            "num_nights": 99,
            "subtotal": "1.00",
            "total_price": "1.00",
        }

        response = self.client.post(self.list_url, payload, format="json")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["guest"], self.guest.id)
        self.assertEqual(response.data["status"], "pending")
        self.assertEqual(response.data["num_nights"], 3)
        self.assertEqual(Decimal(response.data["nightly_rate"]), Decimal("150.00"))
        self.assertEqual(Decimal(response.data["subtotal"]), Decimal("450.00"))
        self.assertEqual(Decimal(response.data["total_price"]), Decimal("450.00"))

    def test_list_bookings_returns_only_authenticated_users_bookings(self):
        self.client.force_authenticate(user=self.guest)

        response = self.client.get(self.list_url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        returned_ids = {item["id"] for item in response.data}
        self.assertEqual(returned_ids, {self.guest_booking.id})

    def test_retrieve_own_booking_succeeds(self):
        self.client.force_authenticate(user=self.guest)

        response = self.client.get(self._detail_url(self.guest_booking.id))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["id"], self.guest_booking.id)
        self.assertEqual(response.data["guest"], self.guest.id)
        self.assertEqual(response.data["property"], self.property_b.id)

    # ------------------------------------------------------------------
    # Unhappy path tests
    # ------------------------------------------------------------------

    def test_unauthenticated_access_is_rejected(self):
        initial_count = Booking.objects.count()
        payload = {
            "property": self.property_a.id,
            "check_in_date": "2027-12-01",
            "check_out_date": "2027-12-05",
            "num_guests": 2,
        }

        list_response = self.client.get(self.list_url)
        create_response = self.client.post(self.list_url, payload, format="json")
        detail_response = self.client.get(self._detail_url(self.guest_booking.id))

        self.assertEqual(list_response.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(create_response.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(detail_response.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(Booking.objects.count(), initial_count)

    def test_create_booking_with_checkout_before_or_equal_to_checkin_fails(self):
        self.client.force_authenticate(user=self.guest)
        initial_count = Booking.objects.count()
        invalid_date_cases = [
            ("check_out_before_check_in", "2027-12-10", "2027-12-08"),
            ("check_out_equal_to_check_in", "2027-12-10", "2027-12-10"),
        ]

        for label, check_in, check_out in invalid_date_cases:
            with self.subTest(case=label):
                payload = {
                    "property": self.property_a.id,
                    "check_in_date": check_in,
                    "check_out_date": check_out,
                    "num_guests": 2,
                }
                response = self.client.post(self.list_url, payload, format="json")
                self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
                self.assertIn("check_out_date", response.data)

        self.assertEqual(Booking.objects.count(), initial_count)

    def test_create_booking_with_malformed_dates_fails(self):
        self.client.force_authenticate(user=self.guest)
        payload = {
            "property": self.property_a.id,
            "check_in_date": "not-a-date",
            "check_out_date": "2027-12-15",
            "num_guests": 2,
        }

        response = self.client.post(self.list_url, payload, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("check_in_date", response.data)

    def test_create_booking_with_guest_count_over_property_limit_fails(self):
        self.client.force_authenticate(user=self.guest)
        initial_count = Booking.objects.count()
        payload = {
            "property": self.property_a.id,
            "check_in_date": "2027-12-01",
            "check_out_date": "2027-12-04",
            "num_guests": self.property_a.max_guests + 1,
        }

        response = self.client.post(self.list_url, payload, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("num_guests", response.data)
        self.assertEqual(Booking.objects.count(), initial_count)

    def test_create_booking_with_zero_or_negative_guests_fails(self):
        self.client.force_authenticate(user=self.guest)
        initial_count = Booking.objects.count()

        for invalid_guests in (0, -2):
            with self.subTest(num_guests=invalid_guests):
                payload = {
                    "property": self.property_a.id,
                    "check_in_date": "2027-12-01",
                    "check_out_date": "2027-12-04",
                    "num_guests": invalid_guests,
                }
                response = self.client.post(self.list_url, payload, format="json")
                self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
                self.assertIn("num_guests", response.data)

        self.assertEqual(Booking.objects.count(), initial_count)

    def test_create_booking_overlapping_confirmed_or_pending_booking_fails(self):
        self.client.force_authenticate(user=self.guest)
        initial_count = Booking.objects.count()
        # Confirmed booking is 2027-07-10..2027-07-15
        # Pending booking is 2027-08-01..2027-08-05
        overlap_cases = [
            ("exact_match_confirmed", "2027-07-10", "2027-07-15"),
            ("exact_match_pending", "2027-08-01", "2027-08-05"),
            ("starts_before_ends_during", "2027-07-08", "2027-07-12"),
            ("starts_during_ends_after", "2027-07-13", "2027-07-18"),
            ("contained_inside_existing", "2027-07-11", "2027-07-14"),
            ("wraps_existing_booking", "2027-07-08", "2027-07-18"),
            ("boundary_checkout_equals_existing_checkin", "2027-07-07", "2027-07-10"),
            ("boundary_checkin_equals_existing_checkout", "2027-07-15", "2027-07-18"),
        ]

        for label, check_in, check_out in overlap_cases:
            with self.subTest(case=label):
                payload = {
                    "property": self.property_a.id,
                    "check_in_date": check_in,
                    "check_out_date": check_out,
                    "num_guests": 2,
                }
                response = self.client.post(self.list_url, payload, format="json")
                self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
                self.assertIn("non_field_errors", response.data)

        self.assertEqual(Booking.objects.count(), initial_count)

    def test_create_booking_missing_required_fields_fails(self):
        self.client.force_authenticate(user=self.guest)

        response = self.client.post(self.list_url, {}, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        for field in ("property", "check_in_date", "check_out_date", "num_guests"):
            self.assertIn(field, response.data)

    def test_create_booking_for_nonexistent_property_fails(self):
        self.client.force_authenticate(user=self.guest)
        payload = {
            "property": 999999,
            "check_in_date": "2027-12-01",
            "check_out_date": "2027-12-05",
            "num_guests": 2,
        }

        response = self.client.post(self.list_url, payload, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("property", response.data)

    def test_retrieve_another_users_booking_returns_not_found(self):
        self.client.force_authenticate(user=self.guest)

        response = self.client.get(self._detail_url(self.confirmed_booking.id))

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_disallowed_http_methods_return_method_not_allowed(self):
        self.client.force_authenticate(user=self.guest)
        detail_url = self._detail_url(self.guest_booking.id)

        put_response = self.client.put(detail_url, {"num_guests": 1}, format="json")
        patch_response = self.client.patch(detail_url, {"num_guests": 1}, format="json")
        delete_response = self.client.delete(detail_url)

        self.assertEqual(put_response.status_code, status.HTTP_405_METHOD_NOT_ALLOWED)
        self.assertEqual(patch_response.status_code, status.HTTP_405_METHOD_NOT_ALLOWED)
        self.assertEqual(delete_response.status_code, status.HTTP_405_METHOD_NOT_ALLOWED)


class BookingSerializerTests(TestCase):
    """Direct unit tests for BookingSerializer validation and saving."""

    @classmethod
    def setUpTestData(cls):
        cls.host = User.objects.create_user(
            username="serializer_host",
            email="serializer_host@example.com",
            password="testpassword123",
            role=User.ROLE_HOST,
        )
        cls.guest = User.objects.create_user(
            username="serializer_guest",
            email="serializer_guest@example.com",
            password="testpassword123",
            role=User.ROLE_GUEST,
        )
        cls.property = Property.objects.create(
            host=cls.host,
            title="Lakeside Cottage",
            description="Quiet waterfront getaway.",
            property_type="cottage",
            address="55 Lake Shore Rd",
            city="Kelowna",
            state_province="British Columbia",
            postal_code="V1Y1Z2",
            country="Canada",
            bedrooms=2,
            bathrooms=Decimal("1.0"),
            max_guests=3,
            price_per_night=Decimal("125.00"),
            status="published",
        )
        cls.existing_booking = Booking.objects.create(
            property=cls.property,
            guest=cls.guest,
            check_in_date=date(2027, 6, 10),
            check_out_date=date(2027, 6, 14),
            num_guests=2,
            status="confirmed",
        )

    # ------------------------------------------------------------------
    # Happy path tests
    # ------------------------------------------------------------------

    def test_serializer_valid_data_creates_booking_with_calculated_fields(self):
        serializer = BookingSerializer(
            data={
                "property": self.property.id,
                "check_in_date": "2027-06-20",
                "check_out_date": "2027-06-23",
                "num_guests": 3,
            }
        )

        self.assertTrue(serializer.is_valid(), serializer.errors)
        booking = serializer.save(guest=self.guest)

        self.assertEqual(booking.guest, self.guest)
        self.assertEqual(booking.status, "pending")
        self.assertEqual(booking.num_nights, 3)
        self.assertEqual(booking.nightly_rate, Decimal("125.00"))
        self.assertEqual(booking.subtotal, Decimal("375.00"))
        self.assertEqual(booking.total_price, Decimal("375.00"))

    def test_serializer_update_excludes_self_from_overlap_check(self):
        serializer = BookingSerializer(
            instance=self.existing_booking,
            data={"num_guests": 3},
            partial=True,
        )

        self.assertTrue(serializer.is_valid(), serializer.errors)
        updated = serializer.save()
        self.assertEqual(updated.num_guests, 3)

    # ------------------------------------------------------------------
    # Unhappy path tests
    # ------------------------------------------------------------------

    def test_serializer_rejects_invalid_dates(self):
        serializer = BookingSerializer(
            data={
                "property": self.property.id,
                "check_in_date": "2027-06-25",
                "check_out_date": "2027-06-24",
                "num_guests": 2,
            }
        )

        self.assertFalse(serializer.is_valid())
        self.assertIn("check_out_date", serializer.errors)

    def test_serializer_rejects_num_guests_below_one(self):
        serializer = BookingSerializer(
            data={
                "property": self.property.id,
                "check_in_date": "2027-06-20",
                "check_out_date": "2027-06-22",
                "num_guests": 0,
            }
        )

        self.assertFalse(serializer.is_valid())
        self.assertIn("num_guests", serializer.errors)

    def test_serializer_rejects_num_guests_over_property_max(self):
        serializer = BookingSerializer(
            data={
                "property": self.property.id,
                "check_in_date": "2027-06-20",
                "check_out_date": "2027-06-22",
                "num_guests": 4,
            }
        )

        self.assertFalse(serializer.is_valid())
        self.assertIn("num_guests", serializer.errors)

    def test_serializer_rejects_overlapping_booking(self):
        serializer = BookingSerializer(
            data={
                "property": self.property.id,
                "check_in_date": "2027-06-12",
                "check_out_date": "2027-06-16",
                "num_guests": 2,
            }
        )

        self.assertFalse(serializer.is_valid())
        self.assertIn("non_field_errors", serializer.errors)
