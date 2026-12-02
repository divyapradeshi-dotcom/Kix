import React from 'react';
import type { Category } from '../../../wix/storefront/types';

export interface CategoryCardProps {
  category: Category;
  tileBg?: string;
  blendImage?: boolean;
  onSelect?: (category: Category) => void;
}

/** Category showcase tile consuming a Wix storefront Category DTO. */
export function CategoryCard({
  category,
  tileBg = 'var(--tile-sand)',
  blendImage = false,
  onSelect,
}: CategoryCardProps) {
  return (
    <button
      type="button"
      className="kix-category-card"
      onClick={() => onSelect?.(category)}
    >
      <div
        className={`kix-category-tile ${blendImage ? 'kix-tile-blend' : ''}`.trim()}
        style={{ '--tile-bg': tileBg } as React.CSSProperties}
      >
        <img src={category.imageUrl} alt={category.name} loading="lazy" />
      </div>
      <span className="kix-category-name">{category.name}</span>
    </button>
  );
}
