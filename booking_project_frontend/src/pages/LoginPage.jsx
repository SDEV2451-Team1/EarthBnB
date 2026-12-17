import { Link, useNavigate, useLocation } from "react-router";
import MainLayout from "../components/layout/MainLayout";
import LoginForm from "../components/forms/LoginForm";
import useAuth from "../hooks/useAuth";

export default function LoginPage() {
  const { login, isLoggingIn, loginError } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from || "/";

  function handleSubmit(formData) {
    login(formData, {
      onSuccess: () => navigate(from),
    }).catch(() => {}); // Catch prevents an unhandled rejection while loginError renders the message
  }

  return (
    <MainLayout>
      <div className="min-h-[calc(100vh-10rem)] flex items-center justify-center p-4">
        <div className="card bg-base-100 shadow-lg border border-base-200 w-full max-w-md">
          <div className="card-body">
            <h2 className="card-title text-2xl mb-2 text-green-600 justify-center">
              Sign In to EarthBnB
            </h2>
            {loginError && (
              <div className="alert alert-error">
                <span>{loginError.message}</span>
              </div>
            )}
            <LoginForm onSubmit={handleSubmit} isLoading={isLoggingIn} />
            <p className="text-center text-sm mt-2">
              Don't have an account?{" "}
              <Link to="/register" className="link text-green-600">
                Register
              </Link>
            </p>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
