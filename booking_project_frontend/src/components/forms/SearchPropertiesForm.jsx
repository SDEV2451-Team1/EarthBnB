import { usePropertySearchFilters } from '../../hooks/usePropertySearchFilters'

export default function SearchPropertiesForm() {
    const { search, check_in_date, check_out_date, guests, updateFilters } = usePropertySearchFilters()

    return (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
                <label htmlFor="location">Location</label>
                <input
                    id="location"
                    type="text"
                    className="input w-full"
                    placeholder="Enter a location"
                    value={search}
                    onChange={e => updateFilters({ search: e.target.value })}
                />
            </div>

            <div>
                <label htmlFor="check-in">Check-in</label>
                <input
                    id="check-in"
                    type="date"
                    className="input w-full"
                    value={check_in_date}
                    onChange={e => updateFilters({ check_in_date: e.target.value })}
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
                    onChange={e => updateFilters({ check_out_date: e.target.value })}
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
                    onChange={e => updateFilters({ guests: Math.max(1, Number(e.target.value)) })}
                />
            </div>
        </div>
    )
}