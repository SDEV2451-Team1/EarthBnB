import { Link, useNavigate } from "react-router";
import MainLayout from "../components/layout/MainLayout";
import RegisterForm from "../components/forms/RegisterForm";
import useAuth from "../hooks/useAuth";

export default function RegisterPage() {
  const { register, isRegistering, registerError } = useAuth();

  const navigate = useNavigate();

  function handleSubmit(formData) {
    register(formData, {
      onSuccess: () => navigate("/login"),
    }).catch(() => {}); // Catch prevents an unhandled rejection while registerError renders the message
  }

  return (
    <MainLayout>
      <div className="min-h-[calc(100vh-10rem)] flex items-center justify-center p-4">
        <div className="card bg-base-100 shadow-lg border border-base-200 w-full max-w-md">
          <div className="card-body">
            <h2 className="card-title text-2xl mb-2 text-green-600 justify-center">
              Register for EarthBnB
            </h2>
            {registerError && (
              <div className="alert alert-error" role="alert">
                <span>{registerError.message}</span>
              </div>
            )}
            <RegisterForm onSubmit={handleSubmit} isLoading={isRegistering} />
            <p className="text-center text-sm mt-2">
              Already have an account?{" "}
              <Link to="/login" className="link text-green-600">
                Sign In
              </Link>
            </p>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
