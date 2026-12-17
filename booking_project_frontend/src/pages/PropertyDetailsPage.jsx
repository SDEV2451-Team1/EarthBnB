import { Link, useParams } from "react-router";
import MainLayout from "../components/layout/MainLayout";
import BookingForm from "../components/forms/BookingForm";
import useAuth from "../hooks/useAuth";
import usePropertyDetails from "../hooks/usePropertyDetails";

export default function PropertyDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { property, isLoading, isError, error } = usePropertyDetails(id);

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
        <div className="card mx-auto my-12 w-full max-w-xl border border-gray-200 bg-white shadow">
          <div className="card-body items-center gap-3 text-center">
            <h2 className="card-title text-xl font-bold">Property Not Found</h2>
            <p className="text-sm">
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

  const hostName = property.host?.username || property.host?.email || "Host";
  const hostInitial = hostName.charAt(0).toUpperCase();
  const isOwner =
    user?.id != null &&
    property.host?.id != null &&
    String(user.id) === String(property.host.id);

  return (
    <MainLayout>
      <div className="mx-auto grid w-full max-w-5xl grid-cols-1 items-start gap-8 px-5 pb-12 pt-3 lg:grid-cols-[minmax(0,2fr)_minmax(17rem,0.9fr)] lg:gap-7">
        <div className="min-w-0">
          <header className="border-b border-gray-200 pb-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <h1 className="text-2xl font-bold leading-tight sm:text-3xl">
                {property.title}
              </h1>
              {isOwner && (
                <Link
                  to={`/listings/${property.id}/edit`}
                  className="btn btn-sm bg-green-600 text-white hover:bg-green-700 shrink-0"
                >
                  Edit Listing
                </Link>
              )}
            </div>
            <p className="mt-2 text-sm">
              {property.city}, {property.country}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
              {property.property_type && (
                <span className="rounded-md border border-gray-400 px-2 py-0.5 capitalize">
                  {property.property_type}
                </span>
              )}
              <span>
                {property.bedrooms} bed{property.bedrooms == 1 ? "" : "s"}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {Number(property.bathrooms).toFixed(1)} bath
                {property.bathrooms == 1 ? "" : "s"}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Up to {property.max_guests} guest
                {property.max_guests == 1 ? "" : "s"}
              </span>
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
            <p className="mt-2 text-sm leading-6">{property.description}</p>
          </section>

          {property.amenities?.length > 0 && (
            <section className="py-6">
              <h2 className="text-base font-bold text-green-600">Amenities</h2>
              <ul className="mt-3 grid grid-cols-1 gap-x-8 gap-y-2 sm:grid-cols-2">
                {property.amenities.map((amenity) => (
                  <li
                    key={amenity.id || amenity.name}
                    className="flex items-center gap-2 text-sm"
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
              <BookingForm property={property} />
            </div>
          </div>
        </aside>
      </div>
    </MainLayout>
  );
}
