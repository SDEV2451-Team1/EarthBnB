import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router";
import { NotificationProvider } from "./contexts/NotificationContext";
import { AuthProvider } from "./contexts/AuthContext";
import { PropertySearchFiltersProvider } from "./contexts/PropertySearchFiltersContext";
import HomePage from "./pages/HomePage";
import LoginPage from "./pages/LoginPage";

const queryClient = new QueryClient();

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <NotificationProvider>
          <AuthProvider>
            <PropertySearchFiltersProvider>
              <Routes>
                <Route path="/" element={<div>Home</div>} />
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
