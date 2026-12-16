import { useState } from "react";
import { Link, useParams } from "react-router";
import MainLayout from "../components/layout/MainLayout";
import usePropertyDetails from "../hooks/usePropertyDetails";
import { useCreateBooking } from "../hooks/useCreateBooking";

export default function PropertyDetailsPage() {
  const { id } = useParams();
  const { property, isLoading, isError, error } = usePropertyDetails(id);
  const { submitCreateBooking, isCreating } = useCreateBooking();

  const [checkInDate, setCheckInDate] = useState("");
  const [checkOutDate, setCheckOutDate] = useState("");
  const [numGuests, setNumGuests] = useState(1);

  if (isLoading) {
    return (
      <MainLayout>
        <div className="flex min-h-[50vh] items-center justify-center">
          <span className="loading loading-spinner loading-lg text-green-600" />
        </div>
      </MainLayout>
    );
  }

  if (isError || !property) {
    return (
      <MainLayout>
        <div className="card mx-auto my-12 w-full max-w-xl border border-gray-200 bg-white text-gray-900 shadow">
          <div className="card-body items-center gap-3 text-center">
            <h2 className="card-title text-xl font-bold">Property Not Found</h2>
            <p className="text-sm text-gray-600">
              {error?.message || "We could not load this property."}
            </p>
            <Link to="/" className="btn btn-sm bg-green-600 text-white">
              Back to Home
            </Link>
          </div>
        </div>
      </MainLayout>
    );
  }

  const nightlyRate = Number(property.price_per_night) || 0;
  const maxGuests = Number(property.max_guests) || 1;
  const start = checkInDate ? new Date(`${checkInDate}T00:00:00`) : null;
  const end = checkOutDate ? new Date(`${checkOutDate}T00:00:00`) : null;
  const numNights =
    start && end && end > start
      ? Math.round(
          (Date.UTC(end.getFullYear(), end.getMonth(), end.getDate()) -
            Date.UTC(start.getFullYear(), start.getMonth(), start.getDate())) /
            (1000 * 60 * 60 * 24),
        )
      : 0;
  const totalPrice = nightlyRate * numNights;
  const hostName = property.host?.username || property.host?.email || "Host";
  const hostInitial = hostName.charAt(0).toUpperCase();

  const handleBookingSubmit = async (event) => {
    event.preventDefault();
    if (!checkInDate || !checkOutDate || numNights <= 0) {
      return;
    }

    await submitCreateBooking({
      propertyId: property.id,
      checkInDate,
      checkOutDate,
      numGuests: Number(numGuests),
    });
    setCheckInDate("");
    setCheckOutDate("");
    setNumGuests(1);
  };

  return (
    <MainLayout>
      <div className="mx-auto grid w-full max-w-5xl grid-cols-1 items-start gap-8 px-5 pb-12 pt-3 text-gray-900 lg:grid-cols-[minmax(0,2fr)_minmax(17rem,0.9fr)] lg:gap-7">
        <div className="min-w-0">
          <header className="border-b border-gray-200 pb-6">
            <h1 className="text-2xl font-bold leading-tight text-gray-900 sm:text-3xl">
              {property.title}
            </h1>
            <p className="mt-2 text-sm text-gray-600">
              {property.city}, {property.country}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-gray-700">
              {property.property_type && (
                <span className="rounded-md border border-gray-400 px-2 py-0.5 capitalize">
                  {property.property_type}
                </span>
              )}
              <span>{property.bedrooms} beds</span>
              <span aria-hidden="true">·</span>
              <span>{Number(property.bathrooms).toFixed(1)} baths</span>
              {property.average_rating != null && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-green-600">
                    ★ {Number(property.average_rating).toFixed(1)}
                  </span>
                </>
              )}
            </div>
          </header>

          <section className="flex items-center gap-4 border-b border-gray-200 py-6">
            <div
              aria-hidden="true"
              className="flex size-11 shrink-0 items-center justify-center rounded-full bg-green-600 font-semibold text-white"
            >
              {hostInitial}
            </div>
            <p className="text-sm font-medium">
              Hosted by <span className="font-semibold">{hostName}</span>
            </p>
          </section>

          <section className="border-b border-gray-200 py-6">
            <h2 className="text-base font-bold text-green-600">
              About this listing
            </h2>
            <p className="mt-2 text-sm leading-6 text-gray-700">
              {property.description}
            </p>
          </section>

          {property.amenities?.length > 0 && (
            <section className="py-6">
              <h2 className="text-base font-bold text-green-600">Amenities</h2>
              <ul className="mt-3 grid grid-cols-1 gap-x-8 gap-y-2 sm:grid-cols-2">
                {property.amenities.map((amenity) => (
                  <li
                    key={amenity.id || amenity.name}
                    className="flex items-center gap-2 text-sm text-gray-700"
                  >
                    <span
                      aria-hidden="true"
                      className="flex size-4.5 shrink-0 items-center justify-center rounded-full bg-emerald-200 text-xs font-bold text-emerald-800"
                    >
                      ✓
                    </span>
                    {amenity.name}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="w-full lg:pt-1">
          <div className="card rounded-xl border border-gray-200 bg-white shadow-md">
            <div className="card-body gap-4 p-5">
              <div className="flex items-baseline justify-between border-b border-gray-200 pb-4">
                <span className="text-2xl font-bold text-green-600">
                  ${nightlyRate.toFixed(0)}
                </span>
                <span className="text-sm text-gray-500">/ night</span>
              </div>

              <form onSubmit={handleBookingSubmit} className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <div className="form-control">
                    <label
                      htmlFor="check-in"
                      className="mb-1 text-[11px] font-medium uppercase text-gray-600"
                    >
                      Check-in
                    </label>
                    <input
                      id="check-in"
                      type="date"
                      className="input input-sm input-bordered w-full border-gray-300 bg-white text-gray-900"
                      value={checkInDate}
                      onChange={(event) => setCheckInDate(event.target.value)}
                      required
                    />
                  </div>
                  <div className="form-control">
                    <label
                      htmlFor="check-out"
                      className="mb-1 text-[11px] font-medium uppercase text-gray-600"
                    >
                      Check-out
                    </label>
                    <input
                      id="check-out"
                      type="date"
                      className="input input-sm input-bordered w-full border-gray-300 bg-white text-gray-900"
                      value={checkOutDate}
                      min={checkInDate || undefined}
                      onChange={(event) => setCheckOutDate(event.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="form-control">
                  <label
                    htmlFor="guest-count"
                    className="mb-1 text-[11px] font-medium uppercase text-gray-600"
                  >
                    Guests
                  </label>
                  <input
                    id="guest-count"
                    type="number"
                    className="input input-sm input-bordered w-full border-gray-300 bg-white text-gray-900"
                    min={1}
                    max={maxGuests}
                    value={numGuests}
                    onChange={(event) =>
                      setNumGuests(Number(event.target.value))
                    }
                    required
                  />
                </div>

                <div className="form-control">
                  <label
                    htmlFor="total-price"
                    className="mb-1 text-[11px] font-medium uppercase text-gray-600"
                  >
                    Total price
                  </label>
                  <input
                    id="total-price"
                    type="text"
                    className="input input-sm input-bordered w-full border-gray-300 bg-gray-100 text-gray-900"
                    value={numNights > 0 ? `$${totalPrice.toFixed(2)}` : "—"}
                    readOnly
                  />
                </div>

                <button
                  type="submit"
                  className="btn min-h-9 h-9 w-full border-0 bg-green-600 text-sm text-white hover:bg-green-700"
                  disabled={isCreating || numNights <= 0}
                >
                  {isCreating ? "Booking..." : "Reserve"}
                </button>
              </form>
            </div>
          </div>
        </aside>
      </div>
    </MainLayout>
  );
}
