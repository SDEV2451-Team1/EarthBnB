// Implement this.
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import PropertySearchFiltersProvider from "./context/PropertySearchFiltersContext";
import { BrowserRouter, Routes, Route } from "react-router";

const queryClient = new QueryClient();

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <PropertySearchFiltersProvider>
        <BrowserRouter>
          <Routes>
            {/* Define your routes here */}
            <Route path="/" element={<div>Home</div>} />
          </Routes>
        </BrowserRouter>
      </PropertySearchFiltersProvider>
    </QueryClientProvider>
  );
}

export default App;
