import apiClient from "./client";

export async function fetchAmenities() {
  const response = await apiClient("/amenities/");

  if (!response.ok) {
    throw new Error("Failed to fetch amenities");
  }

  return response.json();
}
