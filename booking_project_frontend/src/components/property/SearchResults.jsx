// Imports needed: useProperties (default) from '../../hooks/useProperties'
//                 PropertyCard (default) from './PropertyCard'
//                 SearchResultsPagination (default) from './SearchResultsPagination'

// TODO: Export a default function `SearchResults()` that:
//   1. Calls useProperties() to get { properties, count, isLoading, isError }.
//   2. If isLoading, renders a <section> with:
//      - A green loading banner with a spinner and "Searching for properties…"
//      - A responsive 3-column skeleton grid of 6 placeholder cards
//        (each card has a skeleton image area and three skeleton text lines)
//   3. If isError, renders a <section> with an error alert:
//      "Failed to load properties. Please try again."
//   4. Otherwise renders a <section> with:
//      - A green banner showing the count and "property / properties found"
//      - If properties.length === 0: a centred empty-state message with a house emoji,
//        "No properties found", and "Try adjusting your search or filters."
//      - Otherwise: a responsive 3-column grid of <PropertyCard> components,
//        spreading each property object as props (key={property.id})
//      - <SearchResultsPagination /> below the grid

import usePropertySearchFilters from '../../hooks/usePropertySearchFilters';
import { useProperties } from '../../hooks/useProperties'
import PropertyCard from './PropertyCard'
import SearchResultsPagination from './SearchResultsPagination'
import { useEffect } from 'react'

export default function SearchResults() {
    const { properties, count, isLoading, isError, hasNext } = useProperties()
    const { setPage } = usePropertySearchFilters();

    useEffect(() => {
        setPage(1)
    }, [])

    if (isLoading) {
        return (
            <section>
                <div className="alert bg-green-100 text-green-800 mb-4">
                    <span className="loading loading-spinner"></span>
                    <span>Searching for properties…</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {Array.from({ length: 6 }, (_, index) => (
                        <div key={index} className="card shadow">
                            <div className="skeleton h-48 w-full"></div>
                            <div className="card-body">
                                <div className="skeleton h-4 w-full"></div>
                                <div className="skeleton h-4 w-3/4"></div>
                                <div className="skeleton h-4 w-1/2"></div>
                            </div>
                        </div>
                    ))}
                </div>
            </section>
        )
    }

    if (isError) {
        return (
            <section>
                <div className="alert alert-error">
                    Failed to load properties. Please try again.
                </div>
            </section>
        )
    }

    return (
        <section>
            <div className="alert bg-green-100 text-green-800 mb-4">
                {count} {count === 1 ? 'property' : 'properties'} found
            </div>

            {properties.length === 0 ? (
                <div className="text-center py-12">
                    <div className="text-5xl mb-4">🏠</div>
                    <h2 className="text-xl font-semibold">No properties found</h2>
                    <p className="text-gray-500">Try adjusting your search or filters.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {properties.map(property => (
                        <PropertyCard key={property.id} {...property} />
                    ))}
                </div>
            )}

            <SearchResultsPagination hasNext={hasNext} />
        </section>
    )
}
