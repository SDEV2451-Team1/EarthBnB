// Imports needed: apiClient (default) from './client'
import apiClient from "./client";

// Bookings API functions

// TODO: Export an async function `createBooking({ propertyId, checkInDate, checkOutDate, numGuests })` that
// sends a POST request to /bookings/ with the following JSON body:
//   { property: propertyId, check_in_date: checkInDate, check_out_date: checkOutDate, num_guests: numGuests }
// Return the raw response so the caller can check .ok and parse .json().

export async function createBooking({
  propertyId,
  checkInDate,
  checkOutDate,
  numGuests,
}) {
  return apiClient("/bookings/", {
    method: "POST",
    body: JSON.stringify({
      property: propertyId,
      check_in_date: checkInDate,
      check_out_date: checkOutDate,
      num_guests: numGuests,
    }),
  });
}
