import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import useUpdateProperty from '../../hooks/useUpdateProperty'
import useAmenities from '../../hooks/useAmenities'
import useAuth from '../../hooks/useAuth'
import useNotification from '../../hooks/useNotification'

export default function EditListingForm({ property }) {
    const { submitUpdateProperty, isUpdating } = useUpdateProperty()
    const {
        amenities,
        isLoading: isLoadingAmenities,
        isError: isAmenitiesError,
    } = useAmenities()
    const { user } = useAuth()
    const { showToastNotification } = useNotification()
    const navigate = useNavigate()

    const hostDashboardPath = user?.id != null ? `/hosts/${user.id}` : '/'

    const [title, setTitle] = useState(property?.title ?? '')
    const [description, setDescription] = useState(property?.description ?? '')
    const [propertyType, setPropertyType] = useState(property?.property_type ?? '')
    const [address, setAddress] = useState(property?.address ?? '')
    const [city, setCity] = useState(property?.city ?? '')
    const [stateProvince, setStateProvince] = useState(property?.state_province ?? '')
    const [postalCode, setPostalCode] = useState(property?.postal_code ?? '')
    const [country, setCountry] = useState(property?.country ?? '')
    const [bedrooms, setBedrooms] = useState(
        property?.bedrooms != null ? String(property.bedrooms) : ''
    )
    const [bathrooms, setBathrooms] = useState(
        property?.bathrooms != null ? String(property.bathrooms) : ''
    )
    const [maxGuests, setMaxGuests] = useState(
        property?.max_guests != null ? String(property.max_guests) : ''
    )
    const [pricePerNight, setPricePerNight] = useState(
        property?.price_per_night != null ? String(property.price_per_night) : ''
    )
    const [status, setStatus] = useState(property?.status ?? 'draft')
    const [selectedAmenities, setSelectedAmenities] = useState(() =>
        (property?.amenities ?? []).map((amenity) => amenity.id)
    )
    const [error, setError] = useState('')

    function toggleAmenity(amenityId) {
        setSelectedAmenities((prev) =>
            prev.includes(amenityId)
                ? prev.filter((id) => id !== amenityId)
                : [...prev, amenityId]
        )
    }

    async function handleSubmit(e) {
        e.preventDefault()
        setError('')

        let validationError = ''

        if (!title.trim() || !description.trim() || !propertyType ||
            !address.trim() || !city.trim() || !country.trim()) {
            validationError = 'Please fill in all required fields.'
        } else if (bedrooms === '' || !Number.isInteger(Number(bedrooms)) || Number(bedrooms) < 0) {
            validationError = 'Bedrooms must be a whole number of 0 or more.'
        } else if (bathrooms === '' || Number(bathrooms) <= 0) {
            validationError = 'Bathrooms must be greater than 0.'
        } else if (maxGuests === '' || !Number.isInteger(Number(maxGuests)) || Number(maxGuests) < 1) {
            validationError = 'Max guests must be a whole number of at least 1.'
        } else if (pricePerNight === '' || Number(pricePerNight) <= 0) {
            validationError = 'Price per night must be greater than 0.'
        }

        if (validationError) {
            setError(validationError)
            showToastNotification(validationError, 'error')
            return
        }

        const payload = {
            title: title.trim(),
            description: description.trim(),
            property_type: propertyType,
            address: address.trim(),
            city: city.trim(),
            state_province: stateProvince.trim(),
            postal_code: postalCode.trim(),
            country: country.trim(),
            bedrooms: Number(bedrooms),
            bathrooms: Number(bathrooms),
            max_guests: Number(maxGuests),
            price_per_night: Number(pricePerNight),
            status,
        }

        if (!isLoadingAmenities && !isAmenitiesError) {
            payload.amenities = selectedAmenities
        }

        try {
            await submitUpdateProperty({ id: property.id, data: payload })

            showToastNotification('Property updated successfully!', 'success')
            navigate(hostDashboardPath)
        } catch (err) {
            setError(err.message)
            showToastNotification(err.message, 'error')
        }
    }

    return (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
            <div>
                <label htmlFor="listing-title">Title</label>
                <input
                    id="listing-title"
                    type="text"
                    className="input w-full"
                    value={title}
                    onChange={e => setTitle(e.target.value)}
                    maxLength={255}
                    disabled={isUpdating}
                    required
                />
            </div>

            <div>
                <label htmlFor="listing-description">Description</label>
                <textarea
                    id="listing-description"
                    className="textarea w-full"
                    rows={4}
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                    disabled={isUpdating}
                    required
                />
            </div>

            <div>
                <label htmlFor="listing-type">Property Type</label>
                <select
                    id="listing-type"
                    className="select w-full"
                    value={propertyType}
                    onChange={e => setPropertyType(e.target.value)}
                    disabled={isUpdating}
                    required
                >
                    <option value="">Select a property type</option>
                    <option value="apartment">Apartment</option>
                    <option value="house">House</option>
                    <option value="villa">Villa</option>
                    <option value="condo">Condo</option>
                    <option value="townhouse">Townhouse</option>
                    <option value="cottage">Cottage</option>
                    <option value="studio">Studio</option>
                    <option value="room">Room</option>
                    <option value="other">Other</option>
                </select>
            </div>

            <div>
                <label htmlFor="listing-address">Address</label>
                <input
                    id="listing-address"
                    type="text"
                    className="input w-full"
                    value={address}
                    onChange={e => setAddress(e.target.value)}
                    maxLength={255}
                    disabled={isUpdating}
                    required
                />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label htmlFor="listing-city">City</label>
                    <input
                        id="listing-city"
                        type="text"
                        className="input w-full"
                        value={city}
                        onChange={e => setCity(e.target.value)}
                        maxLength={100}
                        disabled={isUpdating}
                        required
                    />
                </div>

                <div>
                    <label htmlFor="listing-state">State / Province</label>
                    <input
                        id="listing-state"
                        type="text"
                        className="input w-full"
                        value={stateProvince}
                        onChange={e => setStateProvince(e.target.value)}
                        maxLength={100}
                        disabled={isUpdating}
                    />
                </div>

                <div>
                    <label htmlFor="listing-postal-code">Postal Code</label>
                    <input
                        id="listing-postal-code"
                        type="text"
                        className="input w-full"
                        value={postalCode}
                        onChange={e => setPostalCode(e.target.value)}
                        maxLength={20}
                        disabled={isUpdating}
                    />
                </div>

                <div>
                    <label htmlFor="listing-country">Country</label>
                    <input
                        id="listing-country"
                        type="text"
                        className="input w-full"
                        value={country}
                        onChange={e => setCountry(e.target.value)}
                        maxLength={100}
                        disabled={isUpdating}
                        required
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                    <label htmlFor="listing-bedrooms">Bedrooms</label>
                    <input
                        id="listing-bedrooms"
                        type="number"
                        className="input w-full"
                        min={0}
                        step={1}
                        value={bedrooms}
                        onChange={e => setBedrooms(e.target.value)}
                        disabled={isUpdating}
                        required
                    />
                </div>

                <div>
                    <label htmlFor="listing-bathrooms">Bathrooms</label>
                    <input
                        id="listing-bathrooms"
                        type="number"
                        className="input w-full"
                        min={0.5}
                        step={0.5}
                        value={bathrooms}
                        onChange={e => setBathrooms(e.target.value)}
                        disabled={isUpdating}
                        required
                    />
                </div>

                <div>
                    <label htmlFor="listing-max-guests">Max Guests</label>
                    <input
                        id="listing-max-guests"
                        type="number"
                        className="input w-full"
                        min={1}
                        step={1}
                        value={maxGuests}
                        onChange={e => setMaxGuests(e.target.value)}
                        disabled={isUpdating}
                        required
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label htmlFor="listing-price">Price per Night</label>
                    <input
                        id="listing-price"
                        type="number"
                        className="input w-full"
                        min={0}
                        step={0.01}
                        value={pricePerNight}
                        onChange={e => setPricePerNight(e.target.value)}
                        disabled={isUpdating}
                        required
                    />
                </div>

                <div>
                    <label htmlFor="listing-status">Status</label>
                    <select
                        id="listing-status"
                        className="select w-full"
                        value={status}
                        onChange={e => setStatus(e.target.value)}
                        disabled={isUpdating}
                        required
                    >
                        <option value="draft">Draft</option>
                        <option value="published">Published</option>
                        <option value="paused">Paused</option>
                        <option value="archived">Archived</option>
                    </select>
                </div>
            </div>

            <fieldset className="flex flex-col gap-2">
                <legend>Amenities</legend>
                {isLoadingAmenities && (
                    <div className="flex items-center gap-2 text-sm text-base-content/70">
                        <span className="loading loading-spinner loading-xs" />
                        <span>Loading amenities...</span>
                    </div>
                )}
                {isAmenitiesError && (
                    <div className="alert alert-warning text-sm">
                        Could not load amenities. Your existing amenities will be kept if you save now.
                    </div>
                )}
                {!isLoadingAmenities && !isAmenitiesError && amenities.length === 0 && (
                    <p className="text-sm text-base-content/70">No amenities available.</p>
                )}
                {!isLoadingAmenities && !isAmenitiesError && amenities.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {amenities.map((amenity) => (
                            <label
                                key={amenity.id}
                                className="flex items-center gap-2 cursor-pointer text-sm"
                            >
                                <input
                                    type="checkbox"
                                    className="checkbox checkbox-sm"
                                    checked={selectedAmenities.includes(amenity.id)}
                                    onChange={() => toggleAmenity(amenity.id)}
                                    disabled={isUpdating}
                                />
                                <span>{amenity.name}</span>
                            </label>
                        ))}
                    </div>
                )}
            </fieldset>

            {error && (
                <div className="alert alert-error">
                    {error}
                </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3">
                <Link
                    to={hostDashboardPath}
                    className="btn btn-outline sm:flex-1"
                >
                    Cancel
                </Link>
                <button
                    type="submit"
                    className="btn bg-success text-white sm:flex-1"
                    disabled={isUpdating}
                >
                    {isUpdating
                        ? <span className="loading loading-spinner loading-sm" />
                        : 'Save Changes'}
                </button>
            </div>
        </form>
    )
}
