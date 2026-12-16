from decimal import Decimal

from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from booking_app.models import Property

User = get_user_model()


class PropertySearchFilterTests(APITestCase):
    """Happy-path and unhappy-path tests for GET /api/v1/properties/?search=..."""

    @classmethod
    def setUpTestData(cls):
        cls.url = reverse("property-list")
        cls.host = User.objects.create_user(
            username="search_host",
            email="search_host@example.com",
            password="testpassword123",
            role=User.ROLE_HOST,
        )

        # Published properties with distinct field values and controlled overlap
        cls.cabin = Property.objects.create(
            host=cls.host,
            title="Pinecone Mountain Cabin",
            description="Cozy timber retreat featuring a stone fireplace and cedar sauna.",
            property_type="cottage",
            address="742 Evergreen Terrace",
            city="Banff",
            state_province="Alberta",
            postal_code="T1L1K2",
            country="Canada",
            bedrooms=3,
            bathrooms=Decimal("2.0"),
            max_guests=6,
            price_per_night=Decimal("220.00"),
            status="published",
        )
        cls.loft = Property.objects.create(
            host=cls.host,
            title="Harborview Industrial Loft",
            description="Spacious brick interior with skyline windows near mountain transit.",
            property_type="apartment",
            address="88 Dockside Lane",
            city="Vancouver",
            state_province="British Columbia",
            postal_code="V6B1A1",
            country="Canada",
            bedrooms=2,
            bathrooms=Decimal("1.5"),
            max_guests=4,
            price_per_night=Decimal("180.00"),
            status="published",
        )
        cls.villa = Property.objects.create(
            host=cls.host,
            title="Sunlit Coastal Villa",
            description="Private infinity pool overlooking turquoise coves and olive groves.",
            property_type="villa",
            address="19 Cliffside Promenade",
            city="Santorini",
            state_province="South Aegean",
            postal_code="84700",
            country="Greece",
            bedrooms=4,
            bathrooms=Decimal("3.0"),
            max_guests=8,
            price_per_night=Decimal("450.00"),
            status="published",
        )
        cls.studio = Property.objects.create(
            host=cls.host,
            title="Zen Garden Studio",
            description="Minimalist tatami layout steps from historic bamboo temples.",
            property_type="studio",
            address="501 Maple Alley",
            city="Kyoto",
            state_province="Kyoto Prefecture",
            postal_code="6048006",
            country="Japan",
            bedrooms=1,
            bathrooms=Decimal("1.0"),
            max_guests=2,
            price_per_night=Decimal("120.00"),
            status="published",
        )

        # Non-published properties that must never appear in public search results
        cls.draft_property = Property.objects.create(
            host=cls.host,
            title="Hidden Draft Chalet",
            description="Exclusive glacier lookout not yet published.",
            property_type="house",
            address="10 Secret Road",
            city="Zermatt",
            country="Switzerland",
            bedrooms=3,
            bathrooms=Decimal("2.0"),
            max_guests=6,
            price_per_night=Decimal("300.00"),
            status="draft",
        )
        cls.paused_property = Property.objects.create(
            host=cls.host,
            title="Temporarily Paused Bungalow",
            description="Lagoonfront cabana currently unavailable.",
            property_type="cottage",
            address="22 Palm Way",
            city="Nadi",
            country="Fiji",
            bedrooms=2,
            bathrooms=Decimal("1.0"),
            max_guests=4,
            price_per_night=Decimal("250.00"),
            status="paused",
        )
        cls.archived_property = Property.objects.create(
            host=cls.host,
            title="Retired Archived Farmhouse",
            description="Historic vineyard estate no longer active.",
            property_type="house",
            address="99 Old Mill Road",
            city="Siena",
            country="Italy",
            bedrooms=5,
            bathrooms=Decimal("3.0"),
            max_guests=10,
            price_per_night=Decimal("500.00"),
            status="archived",
        )

    def _result_ids(self, response):
        return {item["id"] for item in response.data["results"]}

    # ------------------------------------------------------------------
    # Happy path tests
    # ------------------------------------------------------------------

    def test_search_by_title_exact_and_partial_match(self):
        exact_response = self.client.get(self.url, {"search": "Pinecone"})
        self.assertEqual(exact_response.status_code, status.HTTP_200_OK)
        self.assertEqual(exact_response.data["count"], 1)
        self.assertEqual(self._result_ids(exact_response), {self.cabin.id})

        partial_response = self.client.get(self.url, {"search": "Harbor"})
        self.assertEqual(partial_response.status_code, status.HTTP_200_OK)
        self.assertEqual(partial_response.data["count"], 1)
        self.assertEqual(self._result_ids(partial_response), {self.loft.id})

    def test_search_by_description_exact_and_partial_match(self):
        exact_response = self.client.get(self.url, {"search": "sauna"})
        self.assertEqual(exact_response.status_code, status.HTTP_200_OK)
        self.assertEqual(exact_response.data["count"], 1)
        self.assertEqual(self._result_ids(exact_response), {self.cabin.id})

        partial_response = self.client.get(self.url, {"search": "turquo"})
        self.assertEqual(partial_response.status_code, status.HTTP_200_OK)
        self.assertEqual(partial_response.data["count"], 1)
        self.assertEqual(self._result_ids(partial_response), {self.villa.id})

    def test_search_by_city_exact_and_partial_match(self):
        exact_response = self.client.get(self.url, {"search": "Kyoto"})
        self.assertEqual(exact_response.status_code, status.HTTP_200_OK)
        self.assertEqual(exact_response.data["count"], 1)
        self.assertEqual(self._result_ids(exact_response), {self.studio.id})

        partial_response = self.client.get(self.url, {"search": "Vancou"})
        self.assertEqual(partial_response.status_code, status.HTTP_200_OK)
        self.assertEqual(partial_response.data["count"], 1)
        self.assertEqual(self._result_ids(partial_response), {self.loft.id})

    def test_search_by_country_exact_and_partial_match(self):
        exact_response = self.client.get(self.url, {"search": "Greece"})
        self.assertEqual(exact_response.status_code, status.HTTP_200_OK)
        self.assertEqual(exact_response.data["count"], 1)
        self.assertEqual(self._result_ids(exact_response), {self.villa.id})

        partial_response = self.client.get(self.url, {"search": "Jap"})
        self.assertEqual(partial_response.status_code, status.HTTP_200_OK)
        self.assertEqual(partial_response.data["count"], 1)
        self.assertEqual(self._result_ids(partial_response), {self.studio.id})

    def test_search_is_case_insensitive_across_all_searchable_fields(self):
        cases = [
            # title
            ("pinecone", {self.cabin.id}),
            ("PINECONE", {self.cabin.id}),
            ("PiNeCoNe", {self.cabin.id}),
            # description
            ("fireplace", {self.cabin.id}),
            ("FIREPLACE", {self.cabin.id}),
            ("FiRePlAcE", {self.cabin.id}),
            # city
            ("santorini", {self.villa.id}),
            ("SANTORINI", {self.villa.id}),
            ("SaNtOrInI", {self.villa.id}),
            # country
            ("japan", {self.studio.id}),
            ("JAPAN", {self.studio.id}),
            ("JaPaN", {self.studio.id}),
        ]

        for query, expected_ids in cases:
            with self.subTest(query=query):
                response = self.client.get(self.url, {"search": query})
                self.assertEqual(response.status_code, status.HTTP_200_OK)
                self.assertEqual(response.data["count"], len(expected_ids))
                self.assertEqual(self._result_ids(response), expected_ids)

    def test_search_multi_match_same_field(self):
        response = self.client.get(self.url, {"search": "Canada"})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 2)
        self.assertEqual(self._result_ids(response), {self.cabin.id, self.loft.id})

    def test_search_multi_match_across_different_fields(self):
        # Matches cabin.title ("Mountain") and loft.description ("mountain")
        response = self.client.get(self.url, {"search": "mountain"})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 2)
        self.assertEqual(self._result_ids(response), {self.cabin.id, self.loft.id})

    def test_search_multi_word_requires_all_terms(self):
        # Both cabin and loft are in Canada, but only cabin has "fireplace"
        response = self.client.get(self.url, {"search": "Canada fireplace"})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 1)
        self.assertEqual(self._result_ids(response), {self.cabin.id})

    def test_search_combined_with_property_filters(self):
        type_response = self.client.get(
            self.url, {"search": "Canada", "property_type": "apartment"}
        )
        self.assertEqual(type_response.status_code, status.HTTP_200_OK)
        self.assertEqual(type_response.data["count"], 1)
        self.assertEqual(self._result_ids(type_response), {self.loft.id})

        price_response = self.client.get(
            self.url, {"search": "Canada", "max_price": "200"}
        )
        self.assertEqual(price_response.status_code, status.HTTP_200_OK)
        self.assertEqual(price_response.data["count"], 1)
        self.assertEqual(self._result_ids(price_response), {self.loft.id})

    # ------------------------------------------------------------------
    # Unhappy path & edge case tests
    # ------------------------------------------------------------------

    def test_search_no_match_returns_empty_list(self):
        response = self.client.get(self.url, {"search": "NonExistentAtlantisResort"})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 0)
        self.assertEqual(response.data["results"], [])

    def test_search_excludes_unpublished_properties(self):
        unpublished_queries = [
            "Chalet",        # draft title
            "glacier",       # draft description
            "Zermatt",       # draft city
            "Switzerland",   # draft country
            "Lagoonfront",   # paused description
            "Fiji",          # paused country
            "vineyard",      # archived description
            "Italy",         # archived country
        ]

        for query in unpublished_queries:
            with self.subTest(query=query):
                response = self.client.get(self.url, {"search": query})
                self.assertEqual(response.status_code, status.HTTP_200_OK)
                self.assertEqual(response.data["count"], 0)
                self.assertEqual(response.data["results"], [])

    def test_search_ignores_non_searchable_fields(self):
        non_searchable_queries = [
            "Evergreen",  # address
            "T1L1K2",     # postal_code
            "Alberta",    # state_province
        ]

        for query in non_searchable_queries:
            with self.subTest(query=query):
                response = self.client.get(self.url, {"search": query})
                self.assertEqual(response.status_code, status.HTTP_200_OK)
                self.assertEqual(response.data["count"], 0)
                self.assertEqual(response.data["results"], [])

    def test_search_partial_multi_word_mismatch_returns_empty(self):
        # cabin matches "Pinecone" and villa matches "Greece", but neither matches both
        response = self.client.get(self.url, {"search": "Pinecone Greece"})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 0)
        self.assertEqual(response.data["results"], [])

    def test_search_empty_or_whitespace_returns_all_published_properties(self):
        expected_ids = {
            self.cabin.id,
            self.loft.id,
            self.villa.id,
            self.studio.id,
        }

        for query in ("", "   "):
            with self.subTest(query=repr(query)):
                response = self.client.get(self.url, {"search": query})
                self.assertEqual(response.status_code, status.HTTP_200_OK)
                self.assertEqual(response.data["count"], 4)
                self.assertEqual(self._result_ids(response), expected_ids)

    def test_search_special_characters_and_sql_like_input_handled_safely(self):
        malicious_queries = [
            "'; DROP TABLE booking_app_property; --",
            "%_!@#$^&*()",
            '" OR 1=1 --',
        ]

        for query in malicious_queries:
            with self.subTest(query=query):
                response = self.client.get(self.url, {"search": query})
                self.assertEqual(response.status_code, status.HTTP_200_OK)
                self.assertEqual(response.data["count"], 0)
                self.assertEqual(response.data["results"], [])

        # Confirm database records remain intact
        self.assertEqual(Property.objects.count(), 7)

    def test_search_combined_with_conflicting_filter_returns_empty(self):
        # Santorini matches villa (property_type="villa"), not studio
        response = self.client.get(
            self.url, {"search": "Santorini", "property_type": "studio"}
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 0)
        self.assertEqual(response.data["results"], [])

    def test_search_combined_with_invalid_filter_returns_bad_request(self):
        response = self.client.get(
            self.url, {"search": "Pinecone", "property_type": "spaceship"}
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("property_type", response.data)
