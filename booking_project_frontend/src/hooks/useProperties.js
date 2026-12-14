import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { fetchProperties, createProperty } from '../api/properties'
import { usePropertySearchFilters } from './usePropertySearchFilters'

export function useProperties() {
    const { filters } = usePropertySearchFilters()
    const queryClient = useQueryClient()

    const { data, isLoading, isError } = useQuery({
        queryKey: ['properties', filters],
        queryFn: () => fetchProperties(filters),
    })

    const createPropertyMutation = useMutation({
        mutationFn: createProperty,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['properties'] })
        },
    })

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
    }
}
