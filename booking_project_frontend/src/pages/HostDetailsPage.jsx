import { Link, useParams } from "react-router";
import MainLayout from "../components/layout/MainLayout";
import useAuth from "../hooks/useAuth";
import useHostDetails from "../hooks/useHostDetails";
import useHostProperties from "../hooks/useHostProperties";
import HostPropertyTable from "../components/host/HostPropertyTable";
import usePropertySearchFilters from "../hooks/usePropertySearchFilters";
import HostStatsSection from "../components/host/HostStatsSection";
import SearchResultsPagination from "../components/property/SearchResultsPagination";
import { useEffect } from "react";

const STATUS_TABS = [
  { value: "", label: "All" },
  { value: "published", label: "Published" },
  { value: "draft", label: "Draft" },
  { value: "paused", label: "Paused" },
  { value: "archived", label: "Archived" },
];

export default function HostDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const isWrongHost =
    Boolean(id) && user?.id != null && String(user.id) !== String(id);
  const { host, isError, isLoading, error } = useHostDetails();
  const {
    properties,
    hasNext,
    isLoading: isPropertiesLoading,
    isError: isPropertiesError,
    error: propertiesError,
  } = useHostProperties();

  const { filters, updateFilters } = usePropertySearchFilters();
  const status = filters?.status ?? "";
  const { setPage } = usePropertySearchFilters();

  useEffect(() => {
    setPage(1);
  }, []);

  function handleStatusTabChange(nextStatus) {
    updateFilters({ status: nextStatus, page: 1 });
  }

  const hostName = host?.username || user?.username || "Host";
  const hostInitial = hostName.charAt(0).toUpperCase();

  const sidebar = (
    <ul className="menu p-0 gap-1 w-full">
      {STATUS_TABS.map((tab) => {
        const isActive = status === tab.value;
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
            </button>
          </li>
        );
      })}
    </ul>
  );
  if (isWrongHost)
    return (
      <MainLayout>
        <div className="flex min-h-[40vh] justify-center items-center">
          <div className="card bg-base-100 shadow-xl border border-base-200 max-w-md w-full">
            <div className="card-body items-center text-center gap-3">
              <h2 className="card-title text-xl font-bold">Unauthorized</h2>
              <p className="text-sm text-base-content/70">
                You can only view and manage your own host dashboard.
              </p>
              <div className="card-actions mt-2">
                <Link to="/" className="btn bg-green-600 text-white btn-sm">
                  Back to Home
                </Link>
              </div>
            </div>
          </div>
        </div>
      </MainLayout>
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
      <div className="w-full px-4 pb-10 space-y-6">
        <section className="card">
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
        <HostStatsSection />
        <HostPropertyTable
          properties={properties}
          isLoading={isPropertiesLoading}
          isError={isPropertiesError}
          error={propertiesError}
        />
        <SearchResultsPagination hasNext={hasNext} />
      </div>
    </MainLayout>
  );
}
