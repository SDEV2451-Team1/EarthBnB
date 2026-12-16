export default function HostStatsCard({ title, value, description }) {
    return (
        <div className="stats shadow bg-base-100 w-full">
            <div className="stat">
                <div className="stat-title">{title}</div>
                <div className="stat-value text-green-600">{value ?? "—"}</div>
                {description && (
                    <div className="stat-desc">{description}</div>
                )}
            </div>
        </div>
    )
}
