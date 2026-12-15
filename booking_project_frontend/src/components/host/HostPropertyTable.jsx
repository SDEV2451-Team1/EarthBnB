import PropertyStatusDropdown from './PropertyStatusDropdown'

export default function HostPropertyTable({ properties = [], isLoading, isError, error }) {
    if (isLoading) {
        return (
            <div className="alert bg-green-100 text-green-800">
                <span className="loading loading-spinner"></span>
                <span>Loading properties...</span>
            </div>
        )
    }

    if (isError) {
        return (
            <div className="alert alert-error">
                {error?.message || 'Failed to load properties. Please try again.'}
            </div>
        )
    }

    return (
        <div className="overflow-x-auto lg:overflow-visible">
            <table className="table">
                <thead>
                    <tr>
                        <th>Property</th>
                        <th>Location</th>
                        <th>Price / Night</th>
                        <th>Max Guests</th>
                        <th>Beds / Baths</th>
                        <th>Status</th>
                    </tr>
                </thead>

                <tbody>
                    {properties.length === 0 ? (
                        <tr>
                            <td colSpan={6} className="text-center py-8 text-base-content/60">
                                No properties found.
                            </td>
                        </tr>
                    ) : (
                        properties.map(property => (
                            <tr key={property.id} className="hover">
                                <td>
                                    <div className="font-medium">{property.title}</div>
                                    <div className="text-xs text-base-content/60">
                                        {property.property_type}
                                    </div>
                                </td>
                                <td>{property.city}, {property.country}</td>
                                <td className="font-medium">
                                    ${Number(property.price_per_night).toFixed(2)}
                                </td>
                                <td>{property.max_guests}</td>
                                <td>
                                    {property.bedrooms} bd · {property.bathrooms} ba
                                </td>
                                <td>
                                    <PropertyStatusDropdown property={property} />
                                </td>
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
        </div>
    )
}
