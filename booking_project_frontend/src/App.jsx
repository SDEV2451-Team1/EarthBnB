import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router";
import { NotificationProvider } from "./contexts/NotificationContext";
import { AuthProvider } from "./contexts/AuthContext";
import { PropertySearchFiltersProvider } from "./contexts/PropertySearchFiltersContext";
import HostDetailsPage from "./pages/HostDetailsPage";
import LoginPage from "./pages/LoginPage";
import HomePage from "./pages/HomePage";
import AddListingPage from "./pages/AddListingPage";
import ProtectedRoute from "./components/auth/ProtectedRoute";

const queryClient = new QueryClient();

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <NotificationProvider>
          <AuthProvider>
            <PropertySearchFiltersProvider>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route
                  path="/hosts/:id"
                  element={
                    <ProtectedRoute requiredRole="host">
                      <HostDetailsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/listings/add"
                  element={
                    <ProtectedRoute requiredRole="host">
                      <AddListingPage />
                    </ProtectedRoute>
                  }
                />
              </Routes>
            </PropertySearchFiltersProvider>
          </AuthProvider>
        </NotificationProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
