import { useNavigate } from "react-router";
// import AddListingForm from "../components/forms/AddListingForm";  // Can be uncommented once addListingForm is implemented.
import MainLayout from "../components/layout/MainLayout";
import useAuth from "../hooks/useAuth";
import useNotification from "../hooks/useNotification";

export default function AddListingPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToastNotification } = useNotification();

  function handleSuccess() {
    showToastNotification("Property created successfully.", "success");
    navigate(`/hosts/${user.id}`);
  }

  function handleError(message) {
    showToastNotification(message, "error");
  }

  return (
    <MainLayout>
      <div className="w-full max-w-4xl px-4 pb-10">
        {/* <AddListingForm onSuccess={handleSuccess} onError={handleError} /> */}
      </div>
    </MainLayout>
  );
}
