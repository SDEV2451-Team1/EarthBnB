import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router";
import { NotificationProvider } from "./contexts/NotificationContext";
import { AuthProvider } from "./contexts/AuthContext";
import { PropertySearchFiltersProvider } from "./contexts/PropertySearchFiltersContext";
import LoginPage from "./pages/LoginPage";
import HomePage from "./pages/HomePage";

const queryClient = new QueryClient();

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <NotificationProvider>
          <AuthProvider>
            <PropertySearchFiltersProvider>
              <Routes>
                <Route path="/" element={<HomePage />} />{" "}
                <Route path="/login" element={<LoginPage />} />
              </Routes>
            </PropertySearchFiltersProvider>
          </AuthProvider>
        </NotificationProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
