import { useQuery } from '@tanstack/react-query'
import { fetchPropertyDetails } from '../api/properties'

export function usePropertyDetails(id) {
  const { data: property, isLoading, isError, error } = useQuery({
    queryKey: ['properties', 'detail', id],
    queryFn: () => fetchPropertyDetails(id),
    enabled: !!id,
  })

  return {
    property,
    isLoading,
    isError,
    error,
  }
}

export default usePropertyDetails
