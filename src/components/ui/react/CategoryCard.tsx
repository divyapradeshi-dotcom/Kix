import React from 'react';
import { imgAttrs } from '../../../wix/media';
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
  const attrs = category.imageUrl ? imgAttrs(category.imageUrl, '(min-width: 1024px) 20vw, 50vw') : null;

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
        {attrs && 'src' in attrs ? (
          <img {...attrs} alt={category.name} />
        ) : (
          <div className="kix-tile-placeholder" aria-hidden="true" />
        )}
      </div>
      <span className="kix-category-name">{category.name}</span>
    </button>
  );
}
