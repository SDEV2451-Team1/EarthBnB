import { useEffect, useState } from "react";
import usePropertySearchFilters from "../../../hooks/usePropertySearchFilters";

const PRICE_RANGE_MAX = 1000;

export default function PropertyPriceFilter() {
  const { filters, updateFilters } = usePropertySearchFilters();
  const { min_price, max_price } = filters;
  const [draftMaxPrice, setDraftMaxPrice] = useState(max_price);

  useEffect(() => {
    setDraftMaxPrice(max_price);
  }, [max_price]);

  const minPosition =
    (Math.min(Math.max(min_price, 0), PRICE_RANGE_MAX) / PRICE_RANGE_MAX) * 100;
  const maxPosition =
    (Math.min(Math.max(draftMaxPrice, 0), PRICE_RANGE_MAX) / PRICE_RANGE_MAX) *
    100;

  const commitMaxPrice = (value) => {
    const nextMaxPrice = Math.max(Number(value), min_price);
    setDraftMaxPrice(nextMaxPrice);
    updateFilters({ max_price: nextMaxPrice });
  };

  return (
    <div>
      <div className="flex justify-between">
        <span>Price Range</span>
        <span>
          ${min_price} - ${draftMaxPrice}
        </span>
      </div>

      <div className="relative h-8 flex items-center">
        <div className="absolute w-full h-2 bg-base-300 rounded-full"></div>

        <div
          className="absolute h-2 bg-primary rounded-full"
          style={{
            left: `${minPosition}%`,
            right: `${100 - maxPosition}%`,
          }}
        ></div>

        <input
          type="range"
          aria-label="Minimum price"
          min={0}
          max={PRICE_RANGE_MAX}
          step={50}
          value={min_price}
          onChange={(e) =>
            updateFilters({
              min_price: Math.min(Number(e.target.value), draftMaxPrice),
            })
          }
          className="absolute w-full appearance-none bg-transparent pointer-events-none [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:size-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:pointer-events-auto [&::-moz-range-thumb]:size-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-primary [&::-moz-range-thumb]:pointer-events-auto"
        />

        <input
          type="range"
          aria-label="Maximum price"
          min={0}
          max={PRICE_RANGE_MAX}
          step={50}
          value={draftMaxPrice}
          onChange={(e) => setDraftMaxPrice(Number(e.target.value))}
          onPointerUp={(e) => commitMaxPrice(e.currentTarget.value)}
          onKeyUp={(e) => {
            if (
              [
                "ArrowLeft",
                "ArrowRight",
                "Home",
                "End",
                "PageUp",
                "PageDown",
              ].includes(e.key)
            ) {
              commitMaxPrice(e.currentTarget.value);
            }
          }}
          className="absolute w-full appearance-none bg-transparent pointer-events-none [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:size-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:pointer-events-auto [&::-moz-range-thumb]:size-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-primary [&::-moz-range-thumb]:pointer-events-auto"
        />
      </div>
    </div>
  );
}
