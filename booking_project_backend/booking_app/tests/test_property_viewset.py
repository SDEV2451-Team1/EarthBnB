from datetime import date
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from booking_app.models import Amenity, Booking, Property

User = get_user_model()


class PropertyViewSetBaseTestCase(APITestCase):
    """Shared fixtures and helpers for PropertyViewSet tests."""

    @classmethod
    def setUpTestData(cls):
        cls.list_url = reverse("property-list")

        cls.host = User.objects.create_user(
            username="host_alice",
            email="alice@example.com",
            password="Password123!",
            role="host",
        )
        cls.other_host = User.objects.create_user(
            username="host_bob",
            email="bob@example.com",
            password="Password123!",
            role="host",
        )
        cls.guest = User.objects.create_user(
            username="guest_charlie",
            email="charlie@example.com",
            password="Password123!",
            role="guest",
        )

        cls.wifi = Amenity.objects.create(
            name="Wi-Fi", description="High-speed wireless internet"
        )
        cls.pool = Amenity.objects.create(
            name="Pool", description="Private swimming pool"
        )
        cls.parking = Amenity.objects.create(
            name="Parking", description="Free driveway parking"
        )

    def setUp(self):
        self.published_apartment = Property.objects.create(
            host=self.host,
            title="Downtown Loft",
            description="Bright modern apartment in the city center.",
            property_type="apartment",
            address="100 Main St",
            city="Calgary",
            state_province="AB",
            postal_code="T2P 1J9",
            country="Canada",
            bedrooms=2,
            bathrooms=Decimal("1.5"),
            max_guests=4,
            price_per_night=Decimal("150.00"),
            status="published",
        )
        self.published_apartment.amenities.set([self.wifi, self.parking])

        self.published_villa = Property.objects.create(
            host=self.other_host,
            title="Oceanview Villa",
            description="Spacious beachfront villa with private pool.",
            property_type="villa",
            address="200 Coast Hwy",
            city="Cancun",
            state_province="QR",
            postal_code="77500",
            country="Mexico",
            bedrooms=4,
            bathrooms=Decimal("3.0"),
            max_guests=8,
            price_per_night=Decimal("450.00"),
            status="published",
        )
        self.published_villa.amenities.set([self.wifi, self.pool, self.parking])

        self.published_studio = Property.objects.create(
            host=self.host,
            title="Cozy Mountain Studio",
            description="Compact studio near ski trails.",
            property_type="studio",
            address="55 Alpine Rd",
            city="Banff",
            state_province="AB",
            postal_code="T1L 1A1",
            country="Canada",
            bedrooms=1,
            bathrooms=Decimal("1.0"),
            max_guests=2,
            price_per_night=Decimal("95.00"),
            status="published",
        )
        self.published_studio.amenities.set([self.wifi])

        self.draft_property = Property.objects.create(
            host=self.host,
            title="Draft Cabin",
            description="Not ready for guests yet.",
            property_type="cottage",
            address="10 Forest Ln",
            city="Calgary",
            state_province="AB",
            postal_code="T2P 0A1",
            country="Canada",
            bedrooms=3,
            bathrooms=Decimal("2.0"),
            max_guests=6,
            price_per_night=Decimal("200.00"),
            status="draft",
        )

        self.paused_property = Property.objects.create(
            host=self.host,
            title="Paused Townhouse",
            description="Temporarily paused listing.",
            property_type="townhouse",
            address="20 Oak Ave",
            city="Toronto",
            state_province="ON",
            postal_code="M5V 2T6",
            country="Canada",
            bedrooms=3,
            bathrooms=Decimal("2.5"),
            max_guests=6,
            price_per_night=Decimal("220.00"),
            status="paused",
        )

        self.archived_property = Property.objects.create(
            host=self.other_host,
            title="Archived House",
            description="Old archived listing.",
            property_type="house",
            address="30 Elm St",
            city="Vancouver",
            state_province="BC",
            postal_code="V6B 1A1",
            country="Canada",
            bedrooms=4,
            bathrooms=Decimal("2.0"),
            max_guests=7,
            price_per_night=Decimal("300.00"),
            status="archived",
        )

    def detail_url(self, property_id):
        return reverse("property-detail", kwargs={"pk": property_id})

    def valid_payload(self, **overrides):
        payload = {
            "title": "Sunny Lakefront House",
            "description": "Relaxing family getaway right on the lake.",
            "property_type": "house",
            "address": "789 Lakeview Dr",
            "city": "Kelowna",
            "state_province": "BC",
            "postal_code": "V1Y 6N7",
            "country": "Canada",
            "bedrooms": 3,
            "bathrooms": "2.5",
            "max_guests": 6,
            "price_per_night": "275.00",
            "status": "published",
            "amenities": [self.wifi.id, self.pool.id],
        }
        payload.update(overrides)
        return payload

    def result_ids(self, response):
        return {item["id"] for item in response.data["results"]}


class PropertyListViewTests(PropertyViewSetBaseTestCase):
    """Tests for GET /api/v1/properties/ without filters and pagination."""

    def test_list_no_filters_returns_only_published_properties_publicly(self):
        response = self.client.get(self.list_url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 3)
        self.assertEqual(
            self.result_ids(response),
            {
                self.published_apartment.id,
                self.published_villa.id,
                self.published_studio.id,
            },
        )
        self.assertNotIn(self.draft_property.id, self.result_ids(response))
        self.assertNotIn(self.paused_property.id, self.result_ids(response))
        self.assertNotIn(self.archived_property.id, self.result_ids(response))

    def test_list_returns_read_only_nested_representation(self):
        response = self.client.get(self.list_url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        apartment_data = next(
            item
            for item in response.data["results"]
            if item["id"] == self.published_apartment.id
        )
        self.assertEqual(
            apartment_data["host"],
            {
                "id": self.host.id,
                "username": self.host.username,
                "email": self.host.email,
            },
        )
        amenity_names = {a["name"] for a in apartment_data["amenities"]}
        self.assertEqual(amenity_names, {"Wi-Fi", "Parking"})
        self.assertEqual(apartment_data["photos"], [])

    def test_list_pagination_returns_10_per_page(self):
        # Create 9 more published properties (total = 12 published)
        for i in range(9):
            Property.objects.create(
                host=self.host,
                title=f"Extra Listing {i}",
                description="Extra published property for pagination.",
                property_type="apartment",
                address=f"{i} Test St",
                city="Edmonton",
                country="Canada",
                bedrooms=1,
                bathrooms=Decimal("1.0"),
                max_guests=2,
                price_per_night=Decimal("120.00"),
                status="published",
            )

        page_1 = self.client.get(self.list_url)
        self.assertEqual(page_1.status_code, status.HTTP_200_OK)
        self.assertEqual(page_1.data["count"], 12)
        self.assertEqual(len(page_1.data["results"]), 10)
        self.assertIsNotNone(page_1.data["next"])
        self.assertIsNone(page_1.data["previous"])

        page_2 = self.client.get(self.list_url, {"page": 2})
        self.assertEqual(page_2.status_code, status.HTTP_200_OK)
        self.assertEqual(len(page_2.data["results"]), 2)
        self.assertIsNone(page_2.data["next"])
        self.assertIsNotNone(page_2.data["previous"])

    def test_list_invalid_page_returns_404(self):
        out_of_range = self.client.get(self.list_url, {"page": 999})
        self.assertEqual(out_of_range.status_code, status.HTTP_404_NOT_FOUND)

        non_numeric = self.client.get(self.list_url, {"page": "abc"})
        self.assertEqual(non_numeric.status_code, status.HTTP_404_NOT_FOUND)


class PropertyFilterViewTests(PropertyViewSetBaseTestCase):
    """Tests for all django-filter query parameters on GET /api/v1/properties/."""

    # --- city ---
    def test_filter_by_city_exact_partial_and_case_insensitive(self):
        exact = self.client.get(self.list_url, {"city": "Calgary"})
        self.assertEqual(exact.status_code, status.HTTP_200_OK)
        self.assertEqual(self.result_ids(exact), {self.published_apartment.id})

        partial = self.client.get(self.list_url, {"city": "calg"})
        self.assertEqual(partial.status_code, status.HTTP_200_OK)
        self.assertEqual(self.result_ids(partial), {self.published_apartment.id})

    def test_filter_by_city_no_match_returns_empty_list(self):
        response = self.client.get(self.list_url, {"city": "Atlantis"})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 0)
        self.assertEqual(response.data["results"], [])

    # --- country ---
    def test_filter_by_country_partial_and_case_insensitive(self):
        response = self.client.get(self.list_url, {"country": "can"})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            self.result_ids(response),
            {self.published_apartment.id, self.published_studio.id},
        )

    def test_filter_by_country_no_match_returns_empty_list(self):
        response = self.client.get(self.list_url, {"country": "Japan"})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 0)

    # --- property_type ---
    def test_filter_by_property_type_valid(self):
        response = self.client.get(self.list_url, {"property_type": "villa"})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(self.result_ids(response), {self.published_villa.id})

    def test_filter_by_property_type_invalid_choice_returns_400(self):
        response = self.client.get(self.list_url, {"property_type": "spaceship"})
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("property_type", response.data)

    # --- status ---
    def test_filter_by_status_published_and_non_published(self):
        published_resp = self.client.get(self.list_url, {"status": "published"})
        self.assertEqual(published_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(published_resp.data["count"], 3)

        # Public list queryset is restricted to published properties
        draft_resp = self.client.get(self.list_url, {"status": "draft"})
        self.assertEqual(draft_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(draft_resp.data["count"], 0)

    def test_filter_by_status_invalid_choice_returns_400(self):
        response = self.client.get(self.list_url, {"status": "deleted"})
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("status", response.data)

    # --- min_price & max_price ---
    def test_filter_by_min_price_and_max_price(self):
        min_resp = self.client.get(self.list_url, {"min_price": "150"})
        self.assertEqual(min_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(
            self.result_ids(min_resp),
            {self.published_apartment.id, self.published_villa.id},
        )

        max_resp = self.client.get(self.list_url, {"max_price": "150"})
        self.assertEqual(max_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(
            self.result_ids(max_resp),
            {self.published_apartment.id, self.published_studio.id},
        )

        range_resp = self.client.get(
            self.list_url, {"min_price": "100", "max_price": "200"}
        )
        self.assertEqual(range_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(self.result_ids(range_resp), {self.published_apartment.id})

    def test_filter_by_inverted_price_range_returns_empty(self):
        response = self.client.get(
            self.list_url, {"min_price": "500", "max_price": "100"}
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 0)

    def test_filter_by_non_numeric_price_returns_400(self):
        bad_min = self.client.get(self.list_url, {"min_price": "cheap"})
        self.assertEqual(bad_min.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("min_price", bad_min.data)

        bad_max = self.client.get(self.list_url, {"max_price": "expensive"})
        self.assertEqual(bad_max.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("max_price", bad_max.data)

    # --- bedrooms ---
    def test_filter_by_bedrooms_valid_and_invalid(self):
        response = self.client.get(self.list_url, {"bedrooms": 2})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            self.result_ids(response),
            {self.published_apartment.id, self.published_villa.id},
        )

        bad_resp = self.client.get(self.list_url, {"bedrooms": "two"})
        self.assertEqual(bad_resp.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("bedrooms", bad_resp.data)

    # --- max_guests ---
    def test_filter_by_max_guests_valid_and_invalid(self):
        response = self.client.get(self.list_url, {"max_guests": 5})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(self.result_ids(response), {self.published_villa.id})

        bad_resp = self.client.get(self.list_url, {"max_guests": "many"})
        self.assertEqual(bad_resp.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("max_guests", bad_resp.data)

    # --- amenities (AND logic) ---
    def test_filter_by_single_and_multiple_amenities_and_logic(self):
        single = self.client.get(self.list_url, {"amenities": [self.parking.id]})
        self.assertEqual(single.status_code, status.HTTP_200_OK)
        self.assertEqual(
            self.result_ids(single),
            {self.published_apartment.id, self.published_villa.id},
        )

        # Both Wi-Fi and Pool are only on published_villa
        multiple = self.client.get(
            self.list_url, {"amenities": [self.wifi.id, self.pool.id]}
        )
        self.assertEqual(multiple.status_code, status.HTTP_200_OK)
        self.assertEqual(multiple.data["count"], 1)
        self.assertEqual(self.result_ids(multiple), {self.published_villa.id})

    def test_filter_by_nonexistent_amenity_returns_400(self):
        response = self.client.get(self.list_url, {"amenities": [99999]})
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("amenities", response.data)

    # --- host ---
    def test_filter_by_host_valid_nonexistent_and_invalid(self):
        valid = self.client.get(self.list_url, {"host": self.host.id})
        self.assertEqual(valid.status_code, status.HTTP_200_OK)
        self.assertEqual(
            self.result_ids(valid),
            {self.published_apartment.id, self.published_studio.id},
        )

        missing = self.client.get(self.list_url, {"host": 99999})
        self.assertEqual(missing.status_code, status.HTTP_200_OK)
        self.assertEqual(missing.data["count"], 0)

        invalid = self.client.get(self.list_url, {"host": "not-an-id"})
        self.assertEqual(invalid.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("host", invalid.data)

    # --- check_in & check_out (availability) ---
    def test_filter_by_availability_excludes_overlapping_pending_and_confirmed(self):
        # Confirmed overlapping booking on apartment -> excluded
        Booking.objects.create(
            property=self.published_apartment,
            guest=self.guest,
            check_in_date=date(2027, 6, 10),
            check_out_date=date(2027, 6, 15),
            num_guests=2,
            status="confirmed",
        )
        # Pending overlapping booking on studio -> excluded
        Booking.objects.create(
            property=self.published_studio,
            guest=self.guest,
            check_in_date=date(2027, 6, 14),
            check_out_date=date(2027, 6, 18),
            num_guests=1,
            status="pending",
        )
        # Cancelled overlapping booking on villa -> still available
        Booking.objects.create(
            property=self.published_villa,
            guest=self.guest,
            check_in_date=date(2027, 6, 11),
            check_out_date=date(2027, 6, 14),
            num_guests=4,
            status="cancelled",
        )

        response = self.client.get(
            self.list_url,
            {"check_in": "2027-06-12", "check_out": "2027-06-16"},
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(self.result_ids(response), {self.published_villa.id})

    def test_filter_by_availability_keeps_non_overlapping_and_completed_bookings(self):
        # Completed overlapping booking -> still available
        Booking.objects.create(
            property=self.published_apartment,
            guest=self.guest,
            check_in_date=date(2027, 7, 10),
            check_out_date=date(2027, 7, 15),
            num_guests=2,
            status="completed",
        )
        # Non-overlapping confirmed booking -> still available
        Booking.objects.create(
            property=self.published_studio,
            guest=self.guest,
            check_in_date=date(2027, 8, 1),
            check_out_date=date(2027, 8, 5),
            num_guests=1,
            status="confirmed",
        )

        response = self.client.get(
            self.list_url,
            {"check_in": "2027-07-11", "check_out": "2027-07-14"},
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            self.result_ids(response),
            {
                self.published_apartment.id,
                self.published_villa.id,
                self.published_studio.id,
            },
        )

    def test_filter_by_availability_invalid_date_params_return_400(self):
        only_check_in = self.client.get(self.list_url, {"check_in": "2027-06-10"})
        self.assertEqual(only_check_in.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("check_out", only_check_in.data)

        only_check_out = self.client.get(self.list_url, {"check_out": "2027-06-15"})
        self.assertEqual(only_check_out.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("check_in", only_check_out.data)

        same_day = self.client.get(
            self.list_url,
            {"check_in": "2027-06-10", "check_out": "2027-06-10"},
        )
        self.assertEqual(same_day.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("check_out", same_day.data)

        reversed_dates = self.client.get(
            self.list_url,
            {"check_in": "2027-06-15", "check_out": "2027-06-10"},
        )
        self.assertEqual(reversed_dates.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("check_out", reversed_dates.data)

        malformed = self.client.get(
            self.list_url,
            {"check_in": "not-a-date", "check_out": "2027-06-15"},
        )
        self.assertEqual(malformed.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("check_in", malformed.data)

    # --- combined filters ---
    def test_combined_filters_match_and_no_match(self):
        matching = self.client.get(
            self.list_url,
            {
                "country": "Canada",
                "property_type": "apartment",
                "min_price": "100",
                "max_price": "200",
                "bedrooms": 2,
                "max_guests": 4,
                "amenities": [self.wifi.id, self.parking.id],
                "host": self.host.id,
            },
        )
        self.assertEqual(matching.status_code, status.HTTP_200_OK)
        self.assertEqual(self.result_ids(matching), {self.published_apartment.id})

        contradictory = self.client.get(
            self.list_url,
            {
                "country": "Canada",
                "property_type": "villa",
            },
        )
        self.assertEqual(contradictory.status_code, status.HTTP_200_OK)
        self.assertEqual(contradictory.data["count"], 0)


class PropertyRetrieveViewTests(PropertyViewSetBaseTestCase):
    """Tests for GET /api/v1/properties/{id}/."""

    def test_retrieve_as_authenticated_guest_succeeds(self):
        self.client.force_authenticate(user=self.guest)
        response = self.client.get(self.detail_url(self.published_apartment.id))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["id"], self.published_apartment.id)
        self.assertEqual(response.data["title"], "Downtown Loft")
        self.assertEqual(response.data["host"]["username"], self.host.username)
        self.assertEqual(len(response.data["amenities"]), 2)
        self.assertEqual(response.data["photos"], [])

    def test_retrieve_as_authenticated_host_succeeds(self):
        self.client.force_authenticate(user=self.host)
        response = self.client.get(self.detail_url(self.published_villa.id))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["id"], self.published_villa.id)

    def test_retrieve_unauthenticated_returns_401(self):
        response = self.client.get(self.detail_url(self.published_apartment.id))
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_retrieve_nonexistent_property_returns_404(self):
        self.client.force_authenticate(user=self.guest)
        response = self.client.get(self.detail_url(99999))
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)


class PropertyCreateViewTests(PropertyViewSetBaseTestCase):
    """Tests for POST /api/v1/properties/."""

    def test_create_as_host_with_valid_data_succeeds(self):
        self.client.force_authenticate(user=self.host)
        payload = self.valid_payload()

        response = self.client.post(self.list_url, payload, format="json")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        created = Property.objects.get(pk=response.data["id"])
        self.assertEqual(created.host, self.host)
        self.assertEqual(created.title, payload["title"])
        self.assertEqual(created.price_per_night, Decimal("275.00"))
        self.assertEqual(
            set(created.amenities.values_list("id", flat=True)),
            {self.wifi.id, self.pool.id},
        )

    def test_create_without_optional_fields_uses_defaults(self):
        self.client.force_authenticate(user=self.host)
        payload = {
            "title": "Minimal Room",
            "description": "Simple spare room.",
            "property_type": "room",
            "address": "123 Simple St",
            "city": "Ottawa",
            "country": "Canada",
            "bedrooms": 0,
            "bathrooms": "1.0",
            "max_guests": 1,
            "price_per_night": "60.00",
        }

        response = self.client.post(self.list_url, payload, format="json")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        created = Property.objects.get(pk=response.data["id"])
        self.assertEqual(created.status, "draft")
        self.assertEqual(created.state_province, "")
        self.assertEqual(created.postal_code, "")
        self.assertEqual(created.amenities.count(), 0)

    def test_create_unauthenticated_returns_401(self):
        response = self.client.post(
            self.list_url, self.valid_payload(), format="json"
        )
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_create_as_guest_returns_403(self):
        self.client.force_authenticate(user=self.guest)
        response = self.client.post(
            self.list_url, self.valid_payload(), format="json"
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_create_missing_required_fields_returns_400(self):
        self.client.force_authenticate(user=self.host)
        response = self.client.post(self.list_url, {}, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        for field in (
            "title",
            "description",
            "property_type",
            "address",
            "city",
            "country",
            "bedrooms",
            "bathrooms",
            "max_guests",
            "price_per_night",
        ):
            self.assertIn(field, response.data)

    def test_create_with_invalid_field_values_returns_400(self):
        self.client.force_authenticate(user=self.host)

        invalid_cases = [
            ({"bedrooms": -1}, "bedrooms"),
            ({"bathrooms": "0.0"}, "bathrooms"),
            ({"max_guests": 0}, "max_guests"),
            ({"price_per_night": "0.00"}, "price_per_night"),
            ({"price_per_night": "-25.00"}, "price_per_night"),
            ({"property_type": "castle"}, "property_type"),
            ({"status": "hidden"}, "status"),
            ({"amenities": [99999]}, "amenities"),
        ]

        for overrides, expected_field in invalid_cases:
            with self.subTest(field=expected_field, overrides=overrides):
                response = self.client.post(
                    self.list_url, self.valid_payload(**overrides), format="json"
                )
                self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
                self.assertIn(expected_field, response.data)


class PropertyUpdateViewTests(PropertyViewSetBaseTestCase):
    """Tests for PUT /api/v1/properties/{id}/."""

    def test_update_as_owner_host_succeeds(self):
        self.client.force_authenticate(user=self.host)
        payload = self.valid_payload(
            title="Updated Downtown Loft",
            price_per_night="185.00",
            amenities=[self.pool.id],
        )

        response = self.client.put(
            self.detail_url(self.published_apartment.id), payload, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.published_apartment.refresh_from_db()
        self.assertEqual(self.published_apartment.title, "Updated Downtown Loft")
        self.assertEqual(
            self.published_apartment.price_per_night, Decimal("185.00")
        )
        self.assertEqual(
            list(self.published_apartment.amenities.values_list("id", flat=True)),
            [self.pool.id],
        )

    def test_update_unauthenticated_returns_401(self):
        response = self.client.put(
            self.detail_url(self.published_apartment.id),
            self.valid_payload(),
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_update_as_guest_returns_403(self):
        self.client.force_authenticate(user=self.guest)
        response = self.client.put(
            self.detail_url(self.published_apartment.id),
            self.valid_payload(),
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_update_as_non_owner_host_returns_403(self):
        self.client.force_authenticate(user=self.other_host)
        response = self.client.put(
            self.detail_url(self.published_apartment.id),
            self.valid_payload(title="Hijacked Title"),
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.published_apartment.refresh_from_db()
        self.assertEqual(self.published_apartment.title, "Downtown Loft")

    def test_update_missing_required_fields_returns_400(self):
        self.client.force_authenticate(user=self.host)
        response = self.client.put(
            self.detail_url(self.published_apartment.id),
            {"title": "Incomplete PUT"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_update_with_invalid_values_returns_400(self):
        self.client.force_authenticate(user=self.host)
        response = self.client.put(
            self.detail_url(self.published_apartment.id),
            self.valid_payload(price_per_night="-10.00", bedrooms=-2),
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("price_per_night", response.data)
        self.assertIn("bedrooms", response.data)

    def test_update_nonexistent_property_returns_404(self):
        self.client.force_authenticate(user=self.host)
        response = self.client.put(
            self.detail_url(99999), self.valid_payload(), format="json"
        )
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)


class PropertyPartialUpdateViewTests(PropertyViewSetBaseTestCase):
    """Tests for PATCH /api/v1/properties/{id}/."""

    def test_partial_update_single_field_as_owner_preserves_other_fields(self):
        self.client.force_authenticate(user=self.host)
        response = self.client.patch(
            self.detail_url(self.published_apartment.id),
            {"status": "paused", "price_per_night": "175.00"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.published_apartment.refresh_from_db()
        self.assertEqual(self.published_apartment.status, "paused")
        self.assertEqual(
            self.published_apartment.price_per_night, Decimal("175.00")
        )
        self.assertEqual(self.published_apartment.title, "Downtown Loft")
        self.assertEqual(
            set(self.published_apartment.amenities.values_list("id", flat=True)),
            {self.wifi.id, self.parking.id},
        )

    def test_partial_update_amenities_as_owner_succeeds(self):
        self.client.force_authenticate(user=self.host)
        response = self.client.patch(
            self.detail_url(self.published_apartment.id),
            {"amenities": [self.pool.id]},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.published_apartment.refresh_from_db()
        self.assertEqual(
            list(self.published_apartment.amenities.values_list("id", flat=True)),
            [self.pool.id],
        )

    def test_partial_update_unauthenticated_returns_401(self):
        response = self.client.patch(
            self.detail_url(self.published_apartment.id),
            {"status": "paused"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_partial_update_as_guest_returns_403(self):
        self.client.force_authenticate(user=self.guest)
        response = self.client.patch(
            self.detail_url(self.published_apartment.id),
            {"status": "paused"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_partial_update_as_non_owner_host_returns_403(self):
        self.client.force_authenticate(user=self.other_host)
        response = self.client.patch(
            self.detail_url(self.published_apartment.id),
            {"status": "archived"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.published_apartment.refresh_from_db()
        self.assertEqual(self.published_apartment.status, "published")

    def test_partial_update_with_invalid_values_returns_400(self):
        self.client.force_authenticate(user=self.host)

        invalid_cases = [
            ({"price_per_night": "0.00"}, "price_per_night"),
            ({"bathrooms": "0.0"}, "bathrooms"),
            ({"max_guests": 0}, "max_guests"),
            ({"bedrooms": -1}, "bedrooms"),
            ({"status": "not_a_status"}, "status"),
        ]

        for payload, expected_field in invalid_cases:
            with self.subTest(field=expected_field, payload=payload):
                response = self.client.patch(
                    self.detail_url(self.published_apartment.id),
                    payload,
                    format="json",
                )
                self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
                self.assertIn(expected_field, response.data)

    def test_partial_update_nonexistent_property_returns_404(self):
        self.client.force_authenticate(user=self.host)
        response = self.client.patch(
            self.detail_url(99999), {"title": "Ghost"}, format="json"
        )
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)


class PropertyDeleteViewTests(PropertyViewSetBaseTestCase):
    """Tests for DELETE /api/v1/properties/{id}/."""

    def test_delete_as_owner_host_succeeds(self):
        self.client.force_authenticate(user=self.host)
        property_id = self.published_apartment.id

        response = self.client.delete(self.detail_url(property_id))

        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(Property.objects.filter(pk=property_id).exists())

    def test_delete_unauthenticated_returns_401(self):
        response = self.client.delete(
            self.detail_url(self.published_apartment.id)
        )
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertTrue(
            Property.objects.filter(pk=self.published_apartment.id).exists()
        )

    def test_delete_as_guest_returns_403(self):
        self.client.force_authenticate(user=self.guest)
        response = self.client.delete(
            self.detail_url(self.published_apartment.id)
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertTrue(
            Property.objects.filter(pk=self.published_apartment.id).exists()
        )

    def test_delete_as_non_owner_host_returns_403(self):
        self.client.force_authenticate(user=self.other_host)
        response = self.client.delete(
            self.detail_url(self.published_apartment.id)
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertTrue(
            Property.objects.filter(pk=self.published_apartment.id).exists()
        )

    def test_delete_nonexistent_property_returns_404(self):
        self.client.force_authenticate(user=self.host)
        response = self.client.delete(self.detail_url(99999))
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)


class AmenityViewSetTests(PropertyViewSetBaseTestCase):
    """Tests for GET /api/v1/amenities/."""

    def test_list_amenities_returns_all_sorted_publicly(self):
        url = reverse("amenity-list")
        response = self.client.get(url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIsInstance(response.data, list)
        self.assertEqual(
            response.data,
            [
                {
                    "id": self.parking.id,
                    "name": "Parking",
                    "description": "Free driveway parking",
                },
                {
                    "id": self.pool.id,
                    "name": "Pool",
                    "description": "Private swimming pool",
                },
                {
                    "id": self.wifi.id,
                    "name": "Wi-Fi",
                    "description": "High-speed wireless internet",
                },
            ],
        )

    def test_retrieve_amenity_succeeds_publicly(self):
        url = reverse("amenity-detail", kwargs={"pk": self.wifi.id})
        response = self.client.get(url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["id"], self.wifi.id)
        self.assertEqual(response.data["name"], "Wi-Fi")

    def test_amenities_endpoint_is_read_only(self):
        self.client.force_authenticate(user=self.host)

        post_response = self.client.post(
            reverse("amenity-list"), {"name": "Sauna"}, format="json"
        )
        self.assertEqual(
            post_response.status_code, status.HTTP_405_METHOD_NOT_ALLOWED
        )

        delete_response = self.client.delete(
            reverse("amenity-detail", kwargs={"pk": self.wifi.id})
        )
        self.assertEqual(
            delete_response.status_code, status.HTTP_405_METHOD_NOT_ALLOWED
        )
