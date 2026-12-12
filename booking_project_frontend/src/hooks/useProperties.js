import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { fetchProperties, createProperty } from '../api/properties'
import { usePropertySearchFilters } from './usePropertySearchFilters'

export function useProperties() {
    const { search, min_price, max_price, property_type, check_in_date, check_out_date, guests, page } = usePropertySearchFilters()
    const queryClient = useQueryClient()

    const filters = {
        search,
        min_price,
        max_price,
        property_type,
        check_in_date,
        check_out_date,
        guests,
        page,
    }

    const { data, isLoading, error } = useQuery({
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
        error,
        submitCreateProperty: createPropertyMutation.mutateAsync,
        isCreating: createPropertyMutation.isPending,
        createError: createPropertyMutation.error,
    }
}
