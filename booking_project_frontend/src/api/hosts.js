import apiClient from './client'

// These functions call host-specific endpoints that require authentication.

// An async function `fetchHostDetails()` that sends a GET request to /auth/me/.
// Throw an Error if the response is not ok.
// Return the parsed JSON (contains id, username, email, role).

export async function fetchHostDetails() {
  const response = await apiClient('/auth/me/');

  if (!response.ok) {
    throw new Error(`${response.status}: Failed to fetch host details`);
  }

  return response.json();
}

// An async function `fetchHostProperties({ page, status } = {})` that
// builds a URLSearchParams object from page and status (only append each if truthy),
// sends a GET request to /properties/host_properties/ with those query params,
// throws an Error if the response is not ok,
// and returns the parsed JSON (paginated list: { count, next, previous, results }).

export async function fetchHostProperties({ page, status } = {}) {
  const params = new URLSearchParams();

  if (page) params.append('page', page);
  if (status) params.append('status', status);

  const queryString = params.toString();
  const url = queryString ? `/properties/host_properties/?${queryString}` : '/properties/host_properties/';
  const response = await apiClient(url);

  if (!response.ok) {
    throw new Error(`${response.status}: Failed to fetch host properties`);
  }

  return response.json();
}

// An async function `fetchHostStats()` that sends a GET request to /properties/host_stats/.
// Throw an Error if the response is not ok.
// Return the parsed JSON (contains total_listings, bookings_last_30_days, earnings_last_30_days).

export async function fetchHostStats() {
  const response = await apiClient('/properties/host_stats/');

  if (!response.ok) {
    throw new Error(`${response.status}: Failed to fetch host stats`);
  }

  return response.json();
}
