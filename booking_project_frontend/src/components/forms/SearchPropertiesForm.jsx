import { useState } from 'react'
import { usePropertySearchFilters } from '../../hooks/usePropertySearchFilters'

export default function SearchPropertiesForm() {
    const { filters, updateFilters } = usePropertySearchFilters()
    const [search, setSearch] = useState(filters.search)
    const [check_in_date, setCheckInDate] = useState(filters.check_in_date)
    const [check_out_date, setCheckOutDate] = useState(filters.check_out_date)
    const [guests, setGuests] = useState(filters.guests)
    const [error, setError] = useState('')

    function handleSubmit(e) {
        e.preventDefault()
        setError('')

        if ((check_in_date && !check_out_date) || (!check_in_date && check_out_date)) {
            setError('Please enter both check-in and check-out dates.')
            return
        }

        if (check_in_date && check_out_date < check_in_date) {
            setError('Check-out cannot be before check-in.')
            return
        }

        updateFilters({
            search,
            check_in_date,
            check_out_date,
            guests,
        })
    }

    return (
        <form onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                    <label htmlFor="location">Location</label>
                    <input
                        id="location"
                        type="text"
                        className="input w-full"
                        placeholder="Enter a location"
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                    />
                </div>

                <div>
                    <label htmlFor="check-in">Check-in</label>
                    <input
                        id="check-in"
                        type="date"
                        className="input w-full"
                        value={check_in_date}
                        onChange={e => setCheckInDate(e.target.value)}
                    />
                </div>

                <div>
                    <label htmlFor="check-out">Check-out</label>
                    <input
                        id="check-out"
                        type="date"
                        className="input w-full"
                        min={check_in_date}
                        value={check_out_date}
                        onChange={e => setCheckOutDate(e.target.value)}
                    />
                </div>

                <div>
                    <label htmlFor="guests">Guests</label>
                    <input
                        id="guests"
                        type="number"
                        className="input w-full"
                        min={1}
                        value={guests}
                        onChange={e => setGuests(Math.max(1, Number(e.target.value)))}
                    />
                </div>
            </div>

            {error && <p className="text-error mt-2">{error}</p>}

            <button type="submit" className="btn btn-primary mt-4">
                Search
            </button>
        </form>
    )
}
