import usePropertySearchFilters from '../../../hooks/usePropertySearchFilters'

export default function PropertyTypeFilter() {
    const { filters, updateFilters } = usePropertySearchFilters()
    const { property_type } = filters

    return (
        <div>
            <label htmlFor="property-type">Property Type</label>
            <select
                id="property-type"
                className="select w-full"
                value={property_type}
                onChange={e => updateFilters({ property_type: e.target.value })}
            >
                <option value="">All Property Types</option>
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
    )
}
