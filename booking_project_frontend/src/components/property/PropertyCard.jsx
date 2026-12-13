// Imports needed: Link from 'react-router-dom'

// TODO: Export a default function `PropertyCard({ id, title, average_rating, city, country,
//   price_per_night, property_type, bedrooms, bathrooms, photos = [] })` that:
//   1. Finds the primary photo by looking for the item with is_primary === true in photos,
//      falling back to photos[0], then null if the array is empty.
//   2. Renders a DaisyUI compact card (card card-compact, max-w-sm, shadow) with:
//      - A <figure> (h-48, overflow-hidden) that shows:
//          · An <img> of primaryPhoto.image when a photo exists (w-full, h-full, object-cover)
//          · A "No photo available" placeholder div when there is no photo
//      - A card body with:
//          · A row containing the property title (card-title, text-base) and
//            average_rating formatted as "★ X.X" in green (shrink-0)
//          · Location line: "city, country" in gray
//          · A flex-wrap row of small badges/spans for property_type, bedrooms, bathrooms
//            (e.g. "2 beds · 1 bath")
//          · A card-actions row with the price per night (large, green, "/ night" label)
//            and a green "View" <Link> button to /properties/:id

import { Link } from 'react-router'

export default function PropertyCard({
    id,
    title,
    average_rating,
    city,
    country,
    price_per_night,
    property_type,
    bedrooms,
    bathrooms,
    photos = [],
}) {
    const primaryPhoto = photos.find(photo => photo.is_primary === true) || photos[0] || null

    return (
        <div className="card card-compact max-w-sm shadow bg-base-100">
            <figure className="h-48 overflow-hidden">
                {primaryPhoto ? (
                    <img
                        src={primaryPhoto.image}
                        alt={title}
                        className="w-full h-full object-cover"
                    />
                ) : (
                    <div className="w-full h-full bg-gray-100 flex items-center justify-center text-gray-400 text-sm">
                        No photo available
                    </div>
                )}
            </figure>

            <div className="card-body">
                <div className="flex justify-between items-center gap-2">
                    <h2 className="card-title text-base">{title}</h2>
                    <span className="text-green-600 font-medium shrink-0">
                        ★ {Number(average_rating).toFixed(1)}
                    </span>
                </div>

                <p className="text-gray-500 text-sm">{city}, {country}</p>

                <div className="flex flex-wrap gap-2 text-xs text-gray-500 mt-1">
                    <span className="badge badge-outline badge-sm capitalize text-gray-600 text-sm p-2">{property_type}</span>
                    <span>{bedrooms} bed{Number(bedrooms) !== 1 ? 's' : ''}</span>
                    <span>·</span>
                    <span>{bathrooms} bath{Number(bathrooms) !== 1 ? 's' : ''}</span>
                </div>

                <div className="card-actions justify-between items-center mt-2">
                    <div>
                        <span className="text-lg font-bold text-green-600">
                            ${price_per_night}
                        </span>
                        <span className="text-sm text-gray-400"> / night</span>
                    </div>

                    <Link
                        to={`/properties/${id}`}
                        className="btn btn-success btn-sm text-white"
                    >
                        View
                    </Link>
                </div>
            </div>
        </div>
    )
}
