import apiClient from "./client";

// All functions use apiClient so that the Authorization header and
// token-refresh logic are handled automatically.

// An async function `registerUser({ username, email, password, role })` that
// sends a POST request to /auth/register/ with the provided fields as a JSON body.
// Return the raw response so the caller can check .ok and parse .json().
export async function registerUser({ username, email, password, role }) {
  const response = await apiClient("/auth/register/", {
    method: "POST",
    body: JSON.stringify({
      username,
      email,
      password,
      role,
    }),
  });

  return response;
}

// An async function `loginUser({ username, password })` that
// sends a POST request to /auth/login/ with the credentials as a JSON body.
// Return the raw response (contains access + refresh tokens on success).
export async function loginUser({ username, password }) {
  const response = await apiClient("/auth/login/", {
    method: "POST",
    body: JSON.stringify({
      username,
      password,
    }),
  });

  return response;
}

// An async function `refreshToken({ refresh })` that
// sends a POST request to /auth/token/refresh/ with { refresh } as a JSON body.
// Return the raw response (contains a new access token on success).

export async function refreshToken({ refresh }) {
  const response = await apiClient("/auth/token/refresh/", {
    method: "POST",
    body: JSON.stringify({
      refresh,
    }),
  });

  return response;
}

// An async function `fetchMe()` that sends a GET request to /auth/me/.
// Return the raw response (contains id, username, email, role on success).

export async function fetchMe() {
  const response = await apiClient("/auth/me/", {
    method: "GET",
  });

  return response;
}
