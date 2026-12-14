import { useQuery } from '@tanstack/react-query'
import { fetchHostDetails } from '../api/hosts'

export function useHostDetails() {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['hostDetails'],
    queryFn: fetchHostDetails,
  })

  return {
    host: data ?? null,
    hostDetails: data ?? null,
    data: data ?? null,
    isLoading,
    isError,
    error,
  }
}

export default useHostDetails
