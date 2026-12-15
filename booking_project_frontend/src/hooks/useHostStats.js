import { useQuery } from "@tanstack/react-query";
import { fetchHostStats } from "../api/hosts";

export function useHostStats() {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["host-stats"],
    queryFn: fetchHostStats,
  });

  return {
    totalListings: data?.total_listings ?? 0,
    recentBookings: data?.recent_bookings ?? [],
    earnings: Number(data?.earnings_last_30_days ?? 0),
    isLoading,
    isError,
    error,
  };
}

export default useHostStats;
