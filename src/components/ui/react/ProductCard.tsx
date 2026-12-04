import React from 'react';
import { ShoppingBag, Star } from 'lucide-react';
import type { ProductCardDto } from '../../../data/mock';
import { imgAttrs } from '../../../wix/media';
import type { ProductSummary } from '../../../wix/storefront/types';
import { Badge } from './Badge';

export type AnyProductCardItem = ProductCardDto | ProductSummary;

export interface ProductCardProps<T extends AnyProductCardItem = AnyProductCardItem> {
  product: T;
  /** `wide` is the PDP recommendation card: landscape photo, same content. */
  variant?: 'grid' | 'wide';
  selected?: boolean;
  tileBg?: string;
  blendImage?: boolean;
  tileClassName?: string;
  priceLayout?: 'stacked' | 'inline';
  showRating?: boolean;
  adding?: boolean;
  onSelect?: (product: T) => void;
  onAddToBag?: (product: T) => void;
}

function isLegacyProductDto(product: AnyProductCardItem): product is ProductCardDto {
  return 'image' in product && typeof product.price === 'number';
}

/** Merchandising product card supporting both Design System DTOs and Wix storefront ProductSummary DTOs. */
export function ProductCard<T extends AnyProductCardItem = AnyProductCardItem>({
  product,
  variant = 'grid',
  selected = false,
  tileBg,
  blendImage = false,
  tileClassName = '',
  priceLayout = 'stacked',
  showRating,
  adding = false,
  onSelect,
  onAddToBag,
}: ProductCardProps<T>) {
  const isLegacy = isLegacyProductDto(product);
  const imageSrc = isLegacy ? product.image : product.imageUrl;
  const resolvedTileBg = tileBg ?? (isLegacy ? product.tileBg : 'var(--tile-sand)');
  const priceLabel = isLegacy
    ? `$${product.price}`
    : product.fromPrice
      ? `From ${product.price}`
      : product.price !== product.maxPrice
        ? `${product.price} – ${product.maxPrice}`
        : product.price;
  const compareLabel = isLegacy
    ? typeof product.compareAtPrice === 'number'
      ? `$${product.compareAtPrice}`
      : null
    : product.compareAtPrice;
  const isSale = Boolean(compareLabel);
  const badgeLabel = isLegacy ? product.badge?.label ?? null : product.ribbons[0] ?? null;
  const ratingValue = isLegacy ? product.rating : null;
  const shouldShowRating = (showRating ?? isLegacy) && typeof ratingValue === 'number';
  const wixImg = !isLegacy && imageSrc ? imgAttrs(imageSrc, '(min-width: 1024px) 25vw, 50vw') : null;

  return (
    <article
      className={`kix-product-card ${variant === 'wide' ? 'kix-product-card--wide' : ''} ${selected ? 'is-selected' : ''}`.trim()}
      onClick={() => onSelect?.(product)}
    >
      <div
        className={`kix-product-tile ${blendImage ? 'kix-tile-blend' : ''} ${tileClassName}`.trim()}
        style={{ '--tile-bg': resolvedTileBg } as React.CSSProperties}
      >
        {badgeLabel && (
          <Badge variant="card-flag" className="kix-product-flag">
            {badgeLabel}
          </Badge>
        )}
        {isLegacy ? (
          <img src={imageSrc} alt={product.name} loading="lazy" />
        ) : wixImg && 'src' in wixImg ? (
          <img {...wixImg} alt={product.name} />
        ) : (
          <div className="kix-tile-placeholder" aria-hidden="true" />
        )}
        <button
          type="button"
          className="kix-product-bag-btn"
          aria-label={`Add ${product.name} to bag`}
          aria-busy={adding || undefined}
          disabled={adding}
          onClick={(e) => {
            e.stopPropagation();
            onAddToBag?.(product);
          }}
        >
          <ShoppingBag size={14} strokeWidth={2} />
        </button>
      </div>

      {priceLayout === 'inline' ? (
        <div className="kix-product-meta-inline">
          <h3 className="kix-product-name">{product.name}</h3>
          <div className={`kix-product-price ${isSale ? 'is-sale' : ''}`.trim()}>
            <span>{priceLabel}</span>
            {compareLabel && <span className="kix-product-compare">{compareLabel}</span>}
          </div>
        </div>
      ) : (
        <>
          <h3 className="kix-product-name">{product.name}</h3>
          <div className={`kix-product-price ${isSale ? 'is-sale' : ''}`.trim()}>
            <span>{priceLabel}</span>
            {compareLabel && <span className="kix-product-compare">{compareLabel}</span>}
          </div>
        </>
      )}

      {shouldShowRating && ratingValue !== null && (
        <div className="ds-stars" aria-label={`${ratingValue} out of 5 stars`}>
          {[1, 2, 3, 4, 5].map((star) => (
            <Star
              key={star}
              size={11}
              strokeWidth={1.6}
              fill={star <= ratingValue ? '#111111' : '#E5E7EB'}
              color={star <= ratingValue ? '#111111' : '#E5E7EB'}
            />
          ))}
        </div>
      )}
    </article>
  );
}
