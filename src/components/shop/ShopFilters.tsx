import React from 'react';
import type { ShopFilters as ShopFiltersState } from '../../hooks/storefront/useShop';
import type { Facet, PriceRange } from '../../wix/storefront/types';
import { ColorDot, RangeSlider } from '../ui/react';

export interface ShopFiltersProps {
  facets: Facet[];
  priceRange: PriceRange | null;
  filters: ShopFiltersState;
  selectedChoiceIds: string[];
  hasActiveFilters: boolean;
  className?: string;
  onPriceChange: (min: number, max: number) => void;
  onToggleChoice: (choiceId: string) => void;
  onClear: () => void;
}

const priceFmt = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

/** PRICE and COLOR filters composed from the live Wix facets of the current category scope. */
export function ShopFilters({
  facets,
  priceRange,
  filters,
  selectedChoiceIds,
  hasActiveFilters,
  className = '',
  onPriceChange,
  onToggleChoice,
  onClear,
}: ShopFiltersProps) {
  const colorFacets = facets.filter((facet) => facet.isColor && facet.choices.length > 0);
  const colorChoices = colorFacets.flatMap((facet) => facet.choices);
  const multiFacetColor = colorFacets.length > 1;
  const bounds = priceRange;
  const showPrice = bounds !== null && bounds.max > bounds.min;

  const storedMin =
    filters.minPrice != null && filters.minPrice !== '' ? Number(filters.minPrice) : bounds?.min ?? 0;
  const storedMax =
    filters.maxPrice != null && filters.maxPrice !== '' ? Number(filters.maxPrice) : bounds?.max ?? 0;
  const lo = bounds ? clamp(storedMin, bounds.min, bounds.max) : storedMin;
  const hi = bounds ? clamp(storedMax, bounds.min, bounds.max) : storedMax;

  function pickColor(choiceId: string) {
    // One Color facet: picks are OR-ed by the store. Several Color facets (options created per
    // product): the store ANDs facets, so only the newest pick may stay selected.
    if (!multiFacetColor) {
      onToggleChoice(choiceId);
      return;
    }
    const selectedColors = selectedChoiceIds.filter((id) => colorChoices.some((c) => c.id === id));
    if (selectedColors.includes(choiceId)) {
      onToggleChoice(choiceId);
      return;
    }
    selectedColors.forEach((id) => onToggleChoice(id));
    onToggleChoice(choiceId);
  }

  return (
    <section className={`shop-filters ${className}`.trim()} aria-label="Filters">
      <div className="shop-filters-head">
        <h2 className="shop-filters-title">FILTER</h2>
        {hasActiveFilters && (
          <button type="button" className="shop-filters-clear" onClick={onClear}>
            Clear
          </button>
        )}
      </div>

      {showPrice && bounds && (
        <div className="shop-filter-group">
          <h3 className="shop-filter-label">PRICE</h3>
          <RangeSlider
            min={bounds.min}
            max={bounds.max}
            valueMin={lo}
            valueMax={hi}
            minLabel={priceFmt.format(bounds.min)}
            maxLabel={priceFmt.format(bounds.max)}
            onChange={onPriceChange}
          />
        </div>
      )}

      {colorChoices.length > 0 && (
        <div className="shop-filter-group">
          <h3 className="shop-filter-label">COLOR</h3>
          <div className="shop-color-grid" role="group" aria-label="Filter by color">
            {colorChoices.map((choice) => (
              <ColorDot
                key={choice.id}
                color={choice.colorCode || '#D1D5DB'}
                label={`${choice.name} (${choice.count})`}
                title={`${choice.name} (${choice.count})`}
                active={selectedChoiceIds.includes(choice.id)}
                onClick={() => pickColor(choice.id)}
              />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
