import AddListingForm from "../components/forms/AddListingForm";
import MainLayout from "../components/layout/MainLayout";

export default function AddListingPage() {
  return (
    <MainLayout>
      <div className="w-full max-w-4xl px-4 pb-10">
        <AddListingForm />
      </div>
    </MainLayout>
  );
}
