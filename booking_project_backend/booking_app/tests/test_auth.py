from datetime import timedelta

from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import AccessToken, RefreshToken

User = get_user_model()


class LoginEndpointTests(APITestCase):
    """Happy-path and unhappy-path tests for POST /api/v1/auth/login/."""

    @classmethod
    def setUpTestData(cls):
        cls.login_url = reverse("auth-login")
        cls.me_url = reverse("auth-me")
        cls.password = "StrongTestPass123!"

        cls.guest = User.objects.create_user(
            username="auth_guest",
            email="auth_guest@example.com",
            password=cls.password,
            role=User.ROLE_GUEST,
        )
        cls.host = User.objects.create_user(
            username="auth_host",
            email="auth_host@example.com",
            password=cls.password,
            role=User.ROLE_HOST,
        )
        cls.inactive_user = User.objects.create_user(
            username="inactive_user",
            email="inactive_user@example.com",
            password=cls.password,
            role=User.ROLE_GUEST,
            is_active=False,
        )

    # ------------------------------------------------------------------
    # Happy path tests
    # ------------------------------------------------------------------

    def test_login_with_valid_credentials_returns_usable_jwt_tokens(self):
        response = self.client.post(
            self.login_url,
            {"username": self.guest.username, "password": self.password},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)
        self.assertTrue(response.data["access"])
        self.assertTrue(response.data["refresh"])

        # Confirm the returned access token actually authenticates /me/
        me_response = self.client.get(
            self.me_url,
            HTTP_AUTHORIZATION=f"Bearer {response.data['access']}",
        )
        self.assertEqual(me_response.status_code, status.HTTP_200_OK)
        self.assertEqual(me_response.data["id"], self.guest.id)

    def test_login_works_for_both_guest_and_host_roles(self):
        for user in (self.guest, self.host):
            with self.subTest(role=user.role):
                response = self.client.post(
                    self.login_url,
                    {"username": user.username, "password": self.password},
                    format="json",
                )
                self.assertEqual(response.status_code, status.HTTP_200_OK)
                self.assertIn("access", response.data)
                self.assertIn("refresh", response.data)

    # ------------------------------------------------------------------
    # Unhappy path tests
    # ------------------------------------------------------------------

    def test_login_with_wrong_password_returns_unauthorized(self):
        response = self.client.post(
            self.login_url,
            {"username": self.guest.username, "password": "WrongPassword999!"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertNotIn("access", response.data)
        self.assertNotIn("refresh", response.data)

    def test_login_with_nonexistent_username_returns_unauthorized(self):
        response = self.client.post(
            self.login_url,
            {"username": "does_not_exist", "password": self.password},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_login_with_inactive_user_returns_unauthorized(self):
        response = self.client.post(
            self.login_url,
            {"username": self.inactive_user.username, "password": self.password},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_login_with_missing_credentials_returns_bad_request(self):
        cases = [
            ("empty_payload", {}, ("username", "password")),
            ("missing_password", {"username": self.guest.username}, ("password",)),
            ("missing_username", {"password": self.password}, ("username",)),
        ]

        for label, payload, expected_errors in cases:
            with self.subTest(case=label):
                response = self.client.post(self.login_url, payload, format="json")
                self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
                for field in expected_errors:
                    self.assertIn(field, response.data)

    def test_login_disallowed_http_method_returns_method_not_allowed(self):
        response = self.client.get(self.login_url)
        self.assertEqual(response.status_code, status.HTTP_405_METHOD_NOT_ALLOWED)


class TokenRefreshEndpointTests(APITestCase):
    """Happy-path and unhappy-path tests for POST /api/v1/auth/token/refresh/."""

    @classmethod
    def setUpTestData(cls):
        cls.refresh_url = reverse("auth-token-refresh")
        cls.me_url = reverse("auth-me")

        cls.user = User.objects.create_user(
            username="refresh_user",
            email="refresh_user@example.com",
            password="StrongTestPass123!",
            role=User.ROLE_GUEST,
        )

    # ------------------------------------------------------------------
    # Happy path tests
    # ------------------------------------------------------------------

    def test_refresh_with_valid_token_returns_usable_access_token(self):
        refresh = RefreshToken.for_user(self.user)

        response = self.client.post(
            self.refresh_url,
            {"refresh": str(refresh)},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("access", response.data)
        self.assertTrue(response.data["access"])

        # Verify the newly minted access token works against /me/
        me_response = self.client.get(
            self.me_url,
            HTTP_AUTHORIZATION=f"Bearer {response.data['access']}",
        )
        self.assertEqual(me_response.status_code, status.HTTP_200_OK)
        self.assertEqual(me_response.data["id"], self.user.id)

    # ------------------------------------------------------------------
    # Unhappy path tests
    # ------------------------------------------------------------------

    def test_refresh_with_invalid_token_returns_unauthorized(self):
        response = self.client.post(
            self.refresh_url,
            {"refresh": "not.a.valid.jwt.token"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertNotIn("access", response.data)

    def test_refresh_with_expired_token_returns_unauthorized(self):
        expired_refresh = RefreshToken.for_user(self.user)
        expired_refresh.set_exp(lifetime=-timedelta(seconds=10))

        response = self.client.post(
            self.refresh_url,
            {"refresh": str(expired_refresh)},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_refresh_with_access_token_instead_of_refresh_token_returns_unauthorized(
        self,
    ):
        access = AccessToken.for_user(self.user)

        response = self.client.post(
            self.refresh_url,
            {"refresh": str(access)},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_refresh_with_missing_token_returns_bad_request(self):
        response = self.client.post(self.refresh_url, {}, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("refresh", response.data)

    def test_refresh_disallowed_http_method_returns_method_not_allowed(self):
        response = self.client.get(self.refresh_url)
        self.assertEqual(response.status_code, status.HTTP_405_METHOD_NOT_ALLOWED)


class MeEndpointTests(APITestCase):
    """Happy-path and unhappy-path tests for GET /api/v1/auth/me/."""

    @classmethod
    def setUpTestData(cls):
        cls.me_url = reverse("auth-me")

        cls.guest = User.objects.create_user(
            username="me_guest",
            email="me_guest@example.com",
            password="StrongTestPass123!",
            role=User.ROLE_GUEST,
        )
        cls.host = User.objects.create_user(
            username="me_host",
            email="me_host@example.com",
            password="StrongTestPass123!",
            role=User.ROLE_HOST,
        )

    # ------------------------------------------------------------------
    # Happy path tests
    # ------------------------------------------------------------------

    def test_me_with_valid_bearer_token_returns_user_profile(self):
        for user in (self.guest, self.host):
            with self.subTest(role=user.role):
                access = AccessToken.for_user(user)
                response = self.client.get(
                    self.me_url,
                    HTTP_AUTHORIZATION=f"Bearer {access}",
                )

                self.assertEqual(response.status_code, status.HTTP_200_OK)
                self.assertEqual(
                    response.data,
                    {
                        "id": user.id,
                        "username": user.username,
                        "email": user.email,
                        "role": user.role,
                    },
                )
                self.assertNotIn("password", response.data)

    # ------------------------------------------------------------------
    # Unhappy path tests
    # ------------------------------------------------------------------

    def test_me_without_authentication_returns_unauthorized(self):
        response = self.client.get(self.me_url)
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_me_with_invalid_bearer_token_returns_unauthorized(self):
        response = self.client.get(
            self.me_url,
            HTTP_AUTHORIZATION="Bearer invalid.jwt.token",
        )
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_me_with_expired_access_token_returns_unauthorized(self):
        expired_access = AccessToken.for_user(self.guest)
        expired_access.set_exp(lifetime=-timedelta(seconds=10))

        response = self.client.get(
            self.me_url,
            HTTP_AUTHORIZATION=f"Bearer {expired_access}",
        )
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_me_with_refresh_token_as_bearer_returns_unauthorized(self):
        refresh = RefreshToken.for_user(self.guest)

        response = self.client.get(
            self.me_url,
            HTTP_AUTHORIZATION=f"Bearer {refresh}",
        )
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_me_disallowed_http_method_returns_method_not_allowed(self):
        access = AccessToken.for_user(self.guest)

        response = self.client.post(
            self.me_url,
            {},
            format="json",
            HTTP_AUTHORIZATION=f"Bearer {access}",
        )
        self.assertEqual(response.status_code, status.HTTP_405_METHOD_NOT_ALLOWED)
