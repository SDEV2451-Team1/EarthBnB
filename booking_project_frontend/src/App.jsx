import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import PropertySearchFiltersProvider from "./context/PropertySearchFiltersContext";
import { BrowserRouter, Routes, Route } from "react-router";
import { NotificationProvider } from "./contexts/NotificationContext";
import { AuthProvider } from "./contexts/AuthContext";
import { PropertySearchFiltersProvider } from "./contexts/PropertySearchFiltersContext";

const queryClient = new QueryClient();

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <NotificationProvider>
          <AuthProvider>
            <PropertySearchFiltersProvider>
              <Routes>
                {/* Define your routes here */}
                <Route path="/" element={<div>Home</div>} />
              </Routes>
            </PropertySearchFiltersProvider>
          </AuthProvider>
        </NotificationProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
