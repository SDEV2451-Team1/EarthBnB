import { Link } from 'react-router'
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
        <div className="overflow-x-auto lg:overflow-visible rounded-t-xl border border-gray-200 bg-white shadow-sm">
            <table className="table w-full">
                <thead className="bg-[#569E45] text-white text-sm font-semibold border-b-0">
                    <tr className="py-4 pl-6 rounded-tl-xl">
                        <th className="rounded-tl-xl">Property Name</th>
                        <th>Location</th>
                        <th>Price / Night</th>
                        <th>Guests</th>
                        <th>Bedrooms</th>
                        <th>Bathrooms</th>
                        <th>Manage Status</th>
                        <th className="rounded-tr-xl">Actions</th>
                    </tr>
                </thead>

                <tbody>
                    {properties.length === 0 ? (
                        <tr>
                            <td colSpan={8} className="text-center py-8 text-gray-500">
                                No properties found.
                            </td>
                        </tr>
                    ) : (
                        properties.map(property => (
                            <tr key={property.id} className="border-gray-200 even:bg-gray-50 hover:bg-gray-100">
                                <td>
                                    <div className="font-medium text-[#2E7D32]">{property.title}</div>
                                    <div className="text-xs text-gray-500">
                                        {property.property_type}
                                    </div>
                                </td>
                                <td className="text-gray-500">{property.city}, {property.country}</td>
                                <td className="font-medium text-gray-900">
                                    ${Number(property.price_per_night).toFixed(2)}
                                </td>
                                <td className="text-gray-500">{property.max_guests}</td>
                                <td className="text-gray-500">{property.bedrooms}</td>
                                <td className="text-gray-500">{property.bathrooms}</td>
                                <td>
                                    <PropertyStatusDropdown property={property} />
                                </td>
                                <td>
                                    <Link
                                        to={`/listings/${property.id}/edit`}
                                        className="btn btn-outline btn-xs"
                                    >
                                        Edit
                                    </Link>
                                </td>
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
        </div>
    )
}
