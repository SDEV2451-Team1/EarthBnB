import useHostStats from '../../hooks/useHostStats'
import HostStatsCard from './HostStatsCard'

export default function HostStatsSection() {
    const { totalListings, recentBookings, earnings, isLoading, isError } = useHostStats()

    if (isLoading) {
        return (
            <section>
                <div className="alert bg-green-100 text-green-800">
                    <span className="loading loading-spinner"></span>
                    <span>Loading host statistics...</span>
                </div>
            </section>
        )
    }

    if (isError) {
        return (
            <section>
                <div className="alert alert-error">
                    Failed to load host statistics. Please try again.
                </div>
            </section>
        )
    }

    return (
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <HostStatsCard
                title="Total Listings"
                value={totalListings}
                description="Total properties listed"
            />

            <HostStatsCard
                title="Recent Bookings"
                value={recentBookings}
                description="Bookings in the last 30 days"
            />

            <HostStatsCard
                title="Earnings"
                value={`$${Number(earnings).toFixed(2)}`}
                description="Earnings in the last 30 days"
            />
        </section>
    )
}
