import {
  useQuery,
  useMutation,
  useQueryClient,
  keepPreviousData,
} from "@tanstack/react-query";
import { fetchProperties, createProperty } from "../api/properties";
import { usePropertySearchFilters } from "./usePropertySearchFilters";

export function useProperties() {
  const { filters } = usePropertySearchFilters();
  const queryClient = useQueryClient();

  const { data, isLoading, isError } = useQuery({
    queryKey: ["properties", filters],
    queryFn: () => fetchProperties(filters),
    placeholderData: keepPreviousData,
  });

  const createPropertyMutation = useMutation({
    mutationFn: createProperty,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["properties"] });
      queryClient.invalidateQueries({ queryKey: ["host-properties"] });
      queryClient.invalidateQueries({ queryKey: ["host-stats"] });
    },
  });

  return {
    properties: data?.results ?? [],
    count: data?.count ?? 0,
    hasNext: !!data?.next,
    hasPrevious: !!data?.previous,
    isLoading,
    isError,

    submitCreateProperty: createPropertyMutation.mutateAsync,
    isCreating: createPropertyMutation.isPending,
    createError: createPropertyMutation.error,
  };
}
