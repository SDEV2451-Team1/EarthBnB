import { Link, useParams } from "react-router";
import EditListingForm from "../components/forms/EditListingForm";
import MainLayout from "../components/layout/MainLayout";
import useAuth from "../hooks/useAuth";
import usePropertyDetails from "../hooks/usePropertyDetails";

export default function EditListingPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { property, isLoading, isError, error } = usePropertyDetails(id);

  const hostDashboardPath = user?.id != null ? `/hosts/${user.id}` : "/";

  if (isLoading) {
    return (
      <MainLayout>
        <div className="flex min-h-[50vh] items-center justify-center">
          <span
            className="loading loading-spinner loading-lg text-green-600"
            aria-label="Loading property details"
          />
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
            <Link
              to={hostDashboardPath}
              className="btn btn-sm bg-green-600 text-white"
            >
              Back to Dashboard
            </Link>
          </div>
        </div>
      </MainLayout>
    );
  }

  const isWrongHost =
    user?.id == null ||
    property.host?.id == null ||
    String(property.host.id) !== String(user.id);

  if (isWrongHost) {
    return (
      <MainLayout>
        <div className="flex min-h-[40vh] items-center justify-center">
          <div className="card bg-base-100 shadow-xl border border-base-200 max-w-md w-full">
            <div className="card-body items-center text-center gap-3">
              <h2 className="card-title text-xl font-bold">Unauthorized</h2>
              <p className="text-sm text-base-content/70">
                You can only edit your own property listings.
              </p>
              <div className="card-actions mt-2">
                <Link
                  to={hostDashboardPath}
                  className="btn bg-green-600 text-white btn-sm"
                >
                  Back to Dashboard
                </Link>
              </div>
            </div>
          </div>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="w-full max-w-4xl px-4 pb-10">
        <h1 className="text-2xl font-bold mb-6">Edit Listing</h1>
        <EditListingForm key={property.id} property={property} />
      </div>
    </MainLayout>
  );
}
