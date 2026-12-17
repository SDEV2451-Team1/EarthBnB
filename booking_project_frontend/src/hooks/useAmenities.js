import { useQuery } from "@tanstack/react-query";
import { fetchAmenities } from "../api/amenities";

export function useAmenities() {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["amenities"],
    queryFn: fetchAmenities,
  });

  return {
    amenities: data ?? [],
    isLoading,
    isError,
    error,
  };
}

export default useAmenities;
