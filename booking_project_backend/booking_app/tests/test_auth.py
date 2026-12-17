from datetime import timedelta

from django.contrib.auth import get_user_model
from django.contrib.auth.hashers import is_password_usable
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import AccessToken, RefreshToken

User = get_user_model()


class RegistrationEndpointTests(APITestCase):
    """Happy-path and unhappy-path tests for POST /api/v1/auth/register/."""

    @classmethod
    def setUpTestData(cls):
        cls.register_url = reverse("auth-register")
        cls.login_url = reverse("auth-login")
        cls.valid_password = "StrongRegPass123!"

        cls.existing_user = User.objects.create_user(
            username="existing_user",
            email="existing_user@example.com",
            password=cls.valid_password,
            role=User.ROLE_GUEST,
        )

    def _build_payload(self, **overrides):
        payload = {
            "username": "new_user",
            "email": "new_user@example.com",
            "password": self.valid_password,
            "role": User.ROLE_GUEST,
        }
        payload.update(overrides)
        return payload

    # ------------------------------------------------------------------
    # Happy path tests
    # ------------------------------------------------------------------

    def test_register_succeeds_for_both_guest_and_host_roles(self):
        cases = [
            (User.ROLE_GUEST, "new_guest", "new_guest@example.com"),
            (User.ROLE_HOST, "new_host", "new_host@example.com"),
        ]

        for role, username, email in cases:
            with self.subTest(role=role):
                response = self.client.post(
                    self.register_url,
                    self._build_payload(username=username, email=email, role=role),
                    format="json",
                )

                self.assertEqual(response.status_code, status.HTTP_201_CREATED)
                created_user = User.objects.get(username=username)
                self.assertEqual(created_user.role, role)
                self.assertEqual(created_user.email, email)
                self.assertTrue(created_user.is_active)
                self.assertEqual(
                    response.data,
                    {
                        "id": created_user.id,
                        "username": username,
                        "email": email,
                        "role": role,
                    },
                )
                self.assertNotIn("password", response.data)

    def test_register_hashes_password_excludes_it_from_response_and_allows_login(self):
        payload = self._build_payload(
            username="hashed_user",
            email="hashed_user@example.com",
        )

        response = self.client.post(self.register_url, payload, format="json")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertNotIn("password", response.data)

        created_user = User.objects.get(username="hashed_user")
        self.assertNotEqual(created_user.password, self.valid_password)
        self.assertTrue(is_password_usable(created_user.password))
        self.assertTrue(created_user.check_password(self.valid_password))
        self.assertFalse(created_user.check_password("WrongPassword999!"))

        # Confirm the newly registered user can immediately log in
        login_response = self.client.post(
            self.login_url,
            {"username": "hashed_user", "password": self.valid_password},
            format="json",
        )
        self.assertEqual(login_response.status_code, status.HTTP_200_OK)
        self.assertIn("access", login_response.data)
        self.assertIn("refresh", login_response.data)

    def test_register_normalizes_email_to_lowercase(self):
        response = self.client.post(
            self.register_url,
            self._build_payload(
                username="mixed_case_email_user",
                email="  NewHost@Example.COM  ",
                role=User.ROLE_HOST,
            ),
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["email"], "newhost@example.com")
        created_user = User.objects.get(username="mixed_case_email_user")
        self.assertEqual(created_user.email, "newhost@example.com")

    # ------------------------------------------------------------------
    # Unhappy path tests
    # ------------------------------------------------------------------

    def test_register_with_missing_or_blank_fields_returns_bad_request(self):
        initial_count = User.objects.count()
        cases = [
            ("empty_payload", {}, ("username", "email", "password", "role")),
            (
                "missing_username",
                {
                    "email": "no_user@example.com",
                    "password": self.valid_password,
                    "role": User.ROLE_GUEST,
                },
                ("username",),
            ),
            (
                "missing_email",
                {
                    "username": "no_email_user",
                    "password": self.valid_password,
                    "role": User.ROLE_GUEST,
                },
                ("email",),
            ),
            (
                "missing_password",
                {
                    "username": "no_pass_user",
                    "email": "no_pass@example.com",
                    "role": User.ROLE_GUEST,
                },
                ("password",),
            ),
            (
                "missing_role",
                {
                    "username": "no_role_user",
                    "email": "no_role@example.com",
                    "password": self.valid_password,
                },
                ("role",),
            ),
            ("blank_username", self._build_payload(username=""), ("username",)),
            ("blank_email", self._build_payload(email=""), ("email",)),
            ("blank_password", self._build_payload(password=""), ("password",)),
            ("blank_role", self._build_payload(role=""), ("role",)),
        ]

        for label, payload, expected_errors in cases:
            with self.subTest(case=label):
                response = self.client.post(
                    self.register_url, payload, format="json"
                )
                self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
                for field in expected_errors:
                    self.assertIn(field, response.data)

        self.assertEqual(User.objects.count(), initial_count)

    def test_register_with_invalid_email_returns_bad_request(self):
        initial_count = User.objects.count()

        response = self.client.post(
            self.register_url,
            self._build_payload(email="not-a-valid-email"),
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("email", response.data)
        self.assertEqual(User.objects.count(), initial_count)

    def test_register_with_invalid_username_returns_bad_request(self):
        initial_count = User.objects.count()

        response = self.client.post(
            self.register_url,
            self._build_payload(username="invalid username"),
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("username", response.data)
        self.assertEqual(User.objects.count(), initial_count)

    def test_register_with_weak_or_invalid_password_returns_bad_request(self):
        initial_count = User.objects.count()
        cases = [
            ("too_short", "Short1!"),
            ("all_numeric", "1234567890"),
            ("common_password", "password123"),
            ("similar_to_username", "new_user123!"),
        ]

        for label, bad_password in cases:
            with self.subTest(case=label):
                response = self.client.post(
                    self.register_url,
                    self._build_payload(password=bad_password),
                    format="json",
                )
                self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
                self.assertIn("password", response.data)

        self.assertEqual(User.objects.count(), initial_count)

    def test_register_with_unsupported_role_returns_bad_request(self):
        initial_count = User.objects.count()

        for unsupported_role in (User.ROLE_ADMIN, "superuser", "manager"):
            with self.subTest(role=unsupported_role):
                response = self.client.post(
                    self.register_url,
                    self._build_payload(role=unsupported_role),
                    format="json",
                )
                self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
                self.assertIn("role", response.data)

        self.assertEqual(User.objects.count(), initial_count)

    def test_register_with_duplicate_username_returns_bad_request(self):
        initial_count = User.objects.count()

        response = self.client.post(
            self.register_url,
            self._build_payload(
                username=self.existing_user.username,
                email="unique_email@example.com",
            ),
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("username", response.data)
        self.assertEqual(User.objects.count(), initial_count)

    def test_register_with_duplicate_email_returns_bad_request(self):
        initial_count = User.objects.count()
        cases = [
            ("exact_duplicate", self.existing_user.email),
            ("case_insensitive_duplicate", self.existing_user.email.upper()),
            (
                "padded_case_insensitive_duplicate",
                f"  {self.existing_user.email.upper()}  ",
            ),
        ]

        for label, duplicate_email in cases:
            with self.subTest(case=label):
                response = self.client.post(
                    self.register_url,
                    self._build_payload(
                        username=f"unique_user_{label}",
                        email=duplicate_email,
                    ),
                    format="json",
                )
                self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
                self.assertIn("email", response.data)

        self.assertEqual(User.objects.count(), initial_count)

    def test_register_disallowed_http_methods_return_method_not_allowed(self):
        payload = self._build_payload()
        cases = [
            ("GET", lambda: self.client.get(self.register_url)),
            ("PUT", lambda: self.client.put(self.register_url, payload, format="json")),
            (
                "PATCH",
                lambda: self.client.patch(self.register_url, payload, format="json"),
            ),
            ("DELETE", lambda: self.client.delete(self.register_url)),
        ]

        for method, request_fn in cases:
            with self.subTest(method=method):
                response = request_fn()
                self.assertEqual(
                    response.status_code, status.HTTP_405_METHOD_NOT_ALLOWED
                )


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
