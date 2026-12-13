import usePropertySearchFilters from '../../../hooks/usePropertySearchFilters'

export default function PropertyPriceFilter() {
    const { filters, updateFilters } = usePropertySearchFilters()
    const { min_price, max_price } = filters

    return (
        <div>
            <div className="flex justify-between">
                <span>Price Range</span>
                <span>${min_price} - ${max_price}</span>
            </div>

            <div className="relative h-8 flex items-center">
                <div className="absolute w-full h-2 bg-base-300 rounded-full"></div>

                <div
                    className="absolute h-2 bg-primary rounded-full"
                    style={{
                        left: `${min_price / 100}%`,
                        right: `${100 - max_price / 100}%`,
                    }}
                ></div>

                <input
                    type="range"
                    aria-label="Minimum price"
                    min={0}
                    max={10000}
                    step={50}
                    value={min_price}
                    onChange={e => updateFilters({
                        min_price: Math.min(Number(e.target.value), max_price),
                    })}
                    className="absolute w-full appearance-none bg-transparent pointer-events-none [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:size-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:pointer-events-auto [&::-moz-range-thumb]:size-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-primary [&::-moz-range-thumb]:pointer-events-auto"
                />

                <input
                    type="range"
                    aria-label="Maximum price"
                    min={0}
                    max={10000}
                    step={50}
                    value={max_price}
                    onChange={e => updateFilters({
                        max_price: Math.max(Number(e.target.value), min_price),
                    })}
                    className="absolute w-full appearance-none bg-transparent pointer-events-none [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:size-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:pointer-events-auto [&::-moz-range-thumb]:size-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-primary [&::-moz-range-thumb]:pointer-events-auto"
                />
            </div>
        </div>
    )
}
