import { Navigate, useLocation, Link } from "react-router";
import MainLayout from "../layout/MainLayout";
import useAuth from "../../hooks/useAuth";

export default function ProtectedRoute({ requiredRole, children }) {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (requiredRole && user.role !== requiredRole) {
    return (
      <MainLayout>
      <div className="flex min-h-[40vh] justify-center items-center">
        <div className="card bg-base-100 shadow-xl border border-base-200 max-w-md w-full">
          <div className="card-body items-center text-center gap-3">
            <h2 className="card-title text-xl font-bold">Unauthorized</h2>
            <p className="text-sm text-base-content/70">
              You do not have permission to access this page.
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
  }

  return children;
}
