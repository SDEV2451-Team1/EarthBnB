import { useState } from 'react'
import { usePropertySearchFilters } from '../../hooks/usePropertySearchFilters'
import { useCreateBooking } from '../../hooks/useCreateBooking'
import useNotification from '../../hooks/useNotification'

export default function BookingForm({ property }) {
    const { filters } = usePropertySearchFilters()
    const { submitCreateBooking, isCreating } = useCreateBooking()
    const { showToastNotification } = useNotification()

    const [checkInDate, setCheckInDate] = useState(filters.check_in_date)
    const [checkOutDate, setCheckOutDate] = useState(filters.check_out_date)
    const [numGuests, setNumGuests] = useState(filters.guests)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')

    const pricePerNight = Number(property.price_per_night)

    const numNights = checkInDate && checkOutDate
        ? Math.max(0, (new Date(checkOutDate) - new Date(checkInDate)) / 86400000)
        : 0

    const totalPrice = numNights * pricePerNight

    function clearMessages() {
        setError('')
        setSuccess('')
    }

    async function handleSubmit(e) {
        e.preventDefault()
        clearMessages()

        const today = new Date()
        today.setHours(0, 0, 0, 0)

        let validationError = ''

        if (!checkInDate || !checkOutDate) {
            validationError = 'Please enter both check-in and check-out dates.'
        } else if (new Date(`${checkInDate}T00:00:00`) < today || new Date(`${checkOutDate}T00:00:00`) < today) {
            validationError = 'Check-in and check-out dates cannot be in the past.'
        } else if (checkOutDate <= checkInDate) {
            validationError = 'Check-out must be after check-in.'
        } else if (!Number.isInteger(numGuests) || numGuests < 1 || numGuests > property.max_guests) {
            validationError = `Please enter between 1 and ${property.max_guests} guests.`
        }

        if (validationError) {
            setError(validationError)
            showToastNotification(validationError, 'error')
            return
        }

        try {
            await submitCreateBooking({
                propertyId: property.id,
                checkInDate,
                checkOutDate,
                numGuests,
            })

            setSuccess('Booking created successfully!')
            setCheckInDate('')
            setCheckOutDate('')
            setNumGuests('')
        } catch (error) {
            setError(error.message)
        }
    }

    return (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
            <h2 className="text-xl font-bold">
                ${pricePerNight.toFixed(2)} / night
            </h2>

            <div>
                <label htmlFor="booking-check-in">Check-in</label>
                <input
                    id="booking-check-in"
                    type="date"
                    className="input w-full"
                    value={checkInDate}
                    onChange={e => {
                        setCheckInDate(e.target.value)
                        clearMessages()
                    }}
                    disabled={isCreating}
                    required
                />
            </div>

            <div>
                <label htmlFor="booking-check-out">Check-out</label>
                <input
                    id="booking-check-out"
                    type="date"
                    className="input w-full"
                    min={checkInDate}
                    value={checkOutDate}
                    onChange={e => {
                        setCheckOutDate(e.target.value)
                        clearMessages()
                    }}
                    disabled={isCreating}
                    required
                />
            </div>

            <div>
                <label htmlFor="booking-guests">Guests</label>
                <input
                    id="booking-guests"
                    type="number"
                    className="input w-full"
                    min={1}
                    max={property.max_guests}
                    value={numGuests}
                    onChange={e => {
                        setNumGuests(e.target.value === '' ? '' : Number(e.target.value))
                        clearMessages()
                    }}
                    disabled={isCreating}
                    required
                />
            </div>

            <div className="divider my-0" />

            <div className="flex justify-between">
                <span>
                    ${pricePerNight.toFixed(2)} x {numNights} {numNights === 1 ? 'night' : 'nights'}
                </span>
                <span>${totalPrice.toFixed(2)}</span>
            </div>

            <div className="flex justify-between font-bold">
                <span>Total</span>
                <span>${totalPrice.toFixed(2)}</span>
            </div>

            {error && (
                <div className="alert alert-error">
                    {error}
                </div>
            )}

            {success && (
                <div className="alert alert-success">
                    {success}
                </div>
            )}

            <button
                type="submit"
                className="btn bg-success w-full text-white"
                disabled={isCreating}
            >
                {isCreating
                    ? <span className="loading loading-spinner loading-sm" />
                    : 'Book Now'}
            </button>
        </form>
    )
}
