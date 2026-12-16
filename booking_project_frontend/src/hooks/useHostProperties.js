import { useQuery } from "@tanstack/react-query";
import { fetchHostProperties } from "../api/hosts";
import usePropertySearchFilters from "./usePropertySearchFilters";

export function useHostProperties() {
  const { filters } = usePropertySearchFilters();
  const { page, status } = filters;

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["host-properties", page, status],
    queryFn: () => fetchHostProperties({ page, status }),
  });

  return {
    properties: data?.results ?? [],
    hasNext: Boolean(data?.next),
    hasPrevious: Boolean(data?.previous),
    isLoading,
    isError,
    error,
  };
}

export default useHostProperties;
