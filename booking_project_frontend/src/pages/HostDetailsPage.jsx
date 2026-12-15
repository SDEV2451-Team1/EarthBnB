import { useState } from "react";
import { Link, useParams } from "react-router";
import MainLayout from "../components/layout/MainLayout";
import useAuth from "../hooks/useAuth";
import useHostDetails from "../hooks/useHostDetails";
import useNotification from "../hooks/useNotification";

const PAGE_SIZE = 10;

const STATUS_TABS = [
  { value: "all", label: "All" },
  { value: "published", label: "Published" },
  { value: "draft", label: "Draft" },
  { value: "paused", label: "Paused" },
  { value: "archived", label: "Archived" },
];

const PROPERTY_STATUSES = ["published", "draft", "paused", "archived"];

const STATUS_BADGE_CLASSES = {
  published: "badge-success",
  draft: "badge-warning",
  paused: "badge-info",
  archived: "badge-ghost",
};

const MOCK_HOST_STATS = {
  bookings_last_30_days: 18,
  earnings_last_30_days: 4850,
};

const MOCK_HOST_PROPERTIES = [
  {
    id: 101,
    title: "Pinecrest Cedar Cabin",
    property_type: "Cabin",
    city: "Asheville",
    country: "United States",
    price_per_night: 215,
    max_guests: 6,
    bedrooms: 3,
    bathrooms: 2,
    status: "published",
  },
  {
    id: 102,
    title: "Lakeside Glass Loft",
    property_type: "Loft",
    city: "Austin",
    country: "United States",
    price_per_night: 180,
    max_guests: 4,
    bedrooms: 2,
    bathrooms: 1,
    status: "published",
  },
  {
    id: 103,
    title: "Coastal Dune Bungalow",
    property_type: "House",
    city: "Carmel",
    country: "United States",
    price_per_night: 310,
    max_guests: 6,
    bedrooms: 3,
    bathrooms: 2,
    status: "published",
  },
  {
    id: 104,
    title: "Old Town Brick Studio",
    property_type: "Apartment",
    city: "Portland",
    country: "United States",
    price_per_night: 125,
    max_guests: 2,
    bedrooms: 1,
    bathrooms: 1,
    status: "draft",
  },
  {
    id: 105,
    title: "Highland Timber A-Frame",
    property_type: "Cabin",
    city: "Bozeman",
    country: "United States",
    price_per_night: 240,
    max_guests: 5,
    bedrooms: 2,
    bathrooms: 2,
    status: "published",
  },
  {
    id: 106,
    title: "Desert Mesa Casita",
    property_type: "Villa",
    city: "Sedona",
    country: "United States",
    price_per_night: 275,
    max_guests: 4,
    bedrooms: 2,
    bathrooms: 2,
    status: "paused",
  },
  {
    id: 107,
    title: "Harbor View Townhouse",
    property_type: "Townhouse",
    city: "Savannah",
    country: "United States",
    price_per_night: 195,
    max_guests: 6,
    bedrooms: 3,
    bathrooms: 2,
    status: "published",
  },
  {
    id: 108,
    title: "Maple Street Garden Flat",
    property_type: "Apartment",
    city: "Burlington",
    country: "United States",
    price_per_night: 140,
    max_guests: 3,
    bedrooms: 1,
    bathrooms: 1,
    status: "published",
  },
  {
    id: 109,
    title: "Riverbend Farmhouse",
    property_type: "House",
    city: "Hudson",
    country: "United States",
    price_per_night: 260,
    max_guests: 8,
    bedrooms: 4,
    bathrooms: 3,
    status: "archived",
  },
  {
    id: 110,
    title: "Skyline Terrace Suite",
    property_type: "Condo",
    city: "Denver",
    country: "United States",
    price_per_night: 165,
    max_guests: 4,
    bedrooms: 2,
    bathrooms: 2,
    status: "published",
  },
  {
    id: 111,
    title: "Redwood Hideaway Cottage",
    property_type: "Cottage",
    city: "Santa Cruz",
    country: "United States",
    price_per_night: 205,
    max_guests: 4,
    bedrooms: 2,
    bathrooms: 1,
    status: "draft",
  },
  {
    id: 112,
    title: "Alpine Ridge Chalet",
    property_type: "Chalet",
    city: "Park City",
    country: "United States",
    price_per_night: 350,
    max_guests: 8,
    bedrooms: 4,
    bathrooms: 3,
    status: "published",
  },
];

function formatStatusLabel(status) {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

export default function HostDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { host, isLoading, isError, error } = useHostDetails();
  const { showToastNotification } = useNotification();

  const [properties, setProperties] = useState(MOCK_HOST_PROPERTIES);
  const [statusFilter, setStatusFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);

  const isWrongHost =
    Boolean(id) && user?.id != null && String(user.id) !== String(id);
  const hasPermissionError = user?.role !== "host" || isWrongHost;

  if (hasPermissionError) {
    return (
      <MainLayout>
        <div className="flex min-h-[40vh] items-center justify-center px-4">
          <div className="card bg-base-100 shadow-xl border border-base-200 max-w-md w-full">
            <div className="card-body items-center text-center gap-3">
              <h2 className="card-title text-xl font-bold">
                Permission Denied
              </h2>
              <p className="text-sm text-base-content/70">
                {isWrongHost
                  ? "You can only view and manage your own host dashboard."
                  : "You do not have permission to access this host page."}
              </p>
              <div className="card-actions mt-2">
                <Link
                  to={
                    user?.role === "host" && user?.id != null
                      ? `/hosts/${user.id}`
                      : "/"
                  }
                  className="btn bg-green-600 hover:bg-green-700 text-white btn-sm"
                >
                  {user?.role === "host" && user?.id != null
                    ? "Go to My Host Profile"
                    : "Back to Home"}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </MainLayout>
    );
  }

  function handleStatusTabChange(nextStatus) {
    setStatusFilter(nextStatus);
    setCurrentPage(1);
  }

  function handlePropertyStatusChange(propertyId, nextStatus) {
    setProperties((prev) =>
      prev.map((property) =>
        property.id === propertyId
          ? { ...property, status: nextStatus }
          : property,
      ),
    );
    showToastNotification(
      `Listing status updated to ${formatStatusLabel(nextStatus)}.`,
      "success",
    );
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }

  const statusCounts = properties.reduce(
    (counts, property) => {
      counts.all += 1;
      counts[property.status] = (counts[property.status] ?? 0) + 1;
      return counts;
    },
    { all: 0, published: 0, draft: 0, paused: 0, archived: 0 },
  );

  const filteredProperties =
    statusFilter === "all"
      ? properties
      : properties.filter((property) => property.status === statusFilter);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredProperties.length / PAGE_SIZE),
  );
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * PAGE_SIZE;
  const paginatedProperties = filteredProperties.slice(
    startIndex,
    startIndex + PAGE_SIZE,
  );

  const hostName = host?.username ?? user?.username ?? "Host";
  const hostInitial = hostName.charAt(0).toUpperCase();

  const sidebar = (
    <ul className="menu p-0 gap-1 w-full">
      {STATUS_TABS.map((tab) => {
        const isActive = statusFilter === tab.value;
        return (
          <li key={tab.value}>
            <button
              type="button"
              onClick={() => handleStatusTabChange(tab.value)}
              className={`flex justify-between items-center ${
                isActive ? "bg-green-600 text-white hover:bg-green-700" : ""
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`badge badge-sm ${
                  isActive ? "bg-white text-green-700 border-0" : "badge-ghost"
                }`}
              >
                {statusCounts[tab.value] ?? 0}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );

  if (isLoading) {
    return (
      <MainLayout sidebar={sidebar} title="Listings">
        <div className="w-full max-w-6xl px-4 py-16 flex flex-col items-center justify-center gap-3">
          <span
            className="loading loading-spinner loading-lg text-green-600"
            aria-label="Loading host dashboard"
          />
          <p className="text-sm text-base-content/70">
            Loading host profile...
          </p>
        </div>
      </MainLayout>
    );
  }

  if (isError) {
    return (
      <MainLayout sidebar={sidebar} title="Listings">
        <div className="w-full max-w-6xl px-4 py-8">
          <div role="alert" className="alert alert-error">
            <span>{error?.message || "Failed to load host details."}</span>
          </div>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout sidebar={sidebar} title="Listings">
      <div className="w-full max-w-6xl px-4 pb-10 space-y-6">
        {/* Host Header */}
        <section className="card bg-base-100 shadow-sm border border-base-200">
          <div className="card-body flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="avatar placeholder">
                <div className="bg-green-600 text-white rounded-full w-14 h-14 flex items-center justify-center text-2xl font-bold">
                  <span>{hostInitial}</span>
                </div>
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-2xl font-bold">{hostName}</h1>
                  <span className="badge badge-success badge-outline badge-sm capitalize">
                    {host?.role ?? user?.role ?? "host"}
                  </span>
                </div>
                <p className="text-sm text-base-content/70">
                  {host?.email || "Host Dashboard"}
                </p>
              </div>
            </div>

            <Link
              to="/listings/add"
              className="btn bg-green-600 hover:bg-green-700 text-white btn-sm sm:btn-md"
            >
              + Add New Listing
            </Link>
          </div>
        </section>

        {/* Host Stats */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="stat bg-base-100 rounded-box shadow-sm border border-base-200">
            <div className="stat-title">Total Listings</div>
            <div className="stat-value text-green-600">{properties.length}</div>
            <div className="stat-desc">
              {statusCounts.published} published currently
            </div>
          </div>

          <div className="stat bg-base-100 rounded-box shadow-sm border border-base-200">
            <div className="stat-title">Bookings (Last 30 Days)</div>
            <div className="stat-value text-green-600">
              {MOCK_HOST_STATS.bookings_last_30_days}
            </div>
            <div className="stat-desc">Across all active properties</div>
          </div>

          <div className="stat bg-base-100 rounded-box shadow-sm border border-base-200">
            <div className="stat-title">Earnings (Last 30 Days)</div>
            <div className="stat-value text-green-600">
              ${MOCK_HOST_STATS.earnings_last_30_days.toLocaleString()}
            </div>
            <div className="stat-desc">Estimated gross payout</div>
          </div>
        </section>

        {/* Property Table */}
        <section className="card bg-base-100 shadow-sm border border-base-200">
          <div className="card-body p-0">
            <div className="px-6 pt-5 pb-3 flex items-center justify-between gap-2 border-b border-base-200">
              <h2 className="text-lg font-semibold">
                Your Listings ({filteredProperties.length})
              </h2>
              <span className="text-xs text-base-content/60">
                Filter: {formatStatusLabel(statusFilter)}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th>Property</th>
                    <th>Location</th>
                    <th>Price / Night</th>
                    <th>Max Guests</th>
                    <th>Beds / Baths</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedProperties.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="text-center py-8 text-base-content/60"
                      >
                        No properties found for the &ldquo;
                        {formatStatusLabel(statusFilter)}&rdquo; status.
                      </td>
                    </tr>
                  ) : (
                    paginatedProperties.map((property) => (
                      <tr key={property.id} className="hover">
                        <td>
                          <div className="font-medium">{property.title}</div>
                          <div className="text-xs text-base-content/60">
                            {property.property_type}
                          </div>
                        </td>
                        <td>
                          {property.city}, {property.country}
                        </td>
                        <td className="font-medium">
                          ${property.price_per_night}
                        </td>
                        <td>{property.max_guests}</td>
                        <td>
                          {property.bedrooms} bd · {property.bathrooms} ba
                        </td>
                        <td>
                          <div className="dropdown dropdown-end">
                            <button
                              type="button"
                              tabIndex={0}
                              className={`badge ${
                                STATUS_BADGE_CLASSES[property.status] ??
                                "badge-ghost"
                              } gap-1 cursor-pointer py-3 px-3`}
                              aria-label={`Change status for ${property.title}`}
                            >
                              <span>{formatStatusLabel(property.status)}</span>
                              <span aria-hidden="true">▾</span>
                            </button>
                            <ul
                              tabIndex={0}
                              className="dropdown-content menu bg-base-100 rounded-box z-20 w-36 p-1.5 shadow-md border border-base-200"
                            >
                              {PROPERTY_STATUSES.map((statusOption) => (
                                <li key={statusOption}>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handlePropertyStatusChange(
                                        property.id,
                                        statusOption,
                                      )
                                    }
                                    className={
                                      property.status === statusOption
                                        ? "active font-semibold"
                                        : ""
                                    }
                                  >
                                    {formatStatusLabel(statusOption)}
                                  </button>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Pagination */}
        <div className="flex justify-center">
          <div className="join">
            <button
              type="button"
              className="join-item btn hover:bg-green-600 hover:text-white"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
            >
              « Previous
            </button>
            <button
              type="button"
              className="join-item btn bg-green-600 text-white pointer-events-none"
              tabIndex={-1}
            >
              Page {safePage} of {totalPages}
            </button>
            <button
              type="button"
              className="join-item btn hover:bg-green-600 hover:text-white"
              disabled={safePage >= totalPages}
              onClick={() =>
                setCurrentPage((page) => Math.min(totalPages, page + 1))
              }
            >
              Next »
            </button>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
