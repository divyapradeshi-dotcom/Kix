import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { useProductDetail } from '../../hooks/storefront/useProductDetail';
import { track } from '../../scripts/analytics';
import { imgAttrs } from '../../wix/media';
import type { ProductSummary } from '../../wix/storefront/types';
import { Button, ColorDot, Input, SizeChip } from '../ui/react';

export interface QuickAddModalProps {
  product: ProductSummary;
  section: 'new_arrivals' | 'popular' | 'shop' | 'related';
  onClose: () => void;
  onAdded?: (product: ProductSummary) => void;
}

/** Compact Kix option-picker modal for adding multi-variant shoes from Home to live Wix Cart V2. */
export function QuickAddModal({ product, section, onClose, onAdded }: QuickAddModalProps) {
  const d = useProductDetail({ slug: product.slug });
  const panelRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const opener = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panelRef.current?.focus();

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      if (opener instanceof HTMLElement) opener.focus();
    };
  }, [onClose]);

  const previewUrl = d.imageUrl || product.imageUrl;
  const img = previewUrl ? imgAttrs(previewUrl, '96px') : null;
  const textModifiers = (d.product?.modifiers ?? []).filter((m) => m.type === 'text');
  const displayPrice = d.price || product.price;
  const displayCompare = d.compareAtPrice;

  async function handleAdd() {
    await d.add();
    track('add_to_cart_clicked', {
      product_id: product.id,
      product_slug: product.slug,
      section,
      source:
        section === 'shop'
          ? 'shop_quick_add_submit'
          : section === 'related'
            ? 'related_quick_add_submit'
            : 'home_quick_add_submit',
      variant_id: d.variant?.variantId,
    });
    onAdded?.(product);
    onClose();
  }

  return (
    <div
      className="kix-quickadd-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={`Choose options for ${product.name}`}
        className="kix-quickadd-panel"
      >
        <div className="kix-quickadd-head">
          <div className="kix-quickadd-summary">
            {img && 'src' in img ? (
              <img {...img} alt={product.name} className="kix-quickadd-thumb" />
            ) : (
              <div className="kix-quickadd-thumb" aria-hidden="true" />
            )}
            <div className="kix-quickadd-meta">
              <h2 className="kix-quickadd-title">{product.name}</h2>
              <div className={`kix-product-price ${displayCompare ? 'is-sale' : ''}`.trim()}>
                <span>{displayPrice}</span>
                {displayCompare && <span className="kix-product-compare">{displayCompare}</span>}
              </div>
              <a
                href={`/products/${encodeURIComponent(product.slug)}`}
                className="kix-inline-link"
                onClick={() => {
                  track(
                    'product_clicked',
                    {
                      product_id: product.id,
                      product_slug: product.slug,
                      section,
                      position: 0,
                      price_label: product.price,
                      is_on_sale: Boolean(product.compareAtPrice),
                    },
                    { immediate: true },
                  );
                }}
              >
                View full details
              </a>
            </div>
          </div>

          <button
            type="button"
            className="kix-header-icon-btn"
            aria-label="Close option picker"
            onClick={onClose}
          >
            <X size={18} strokeWidth={1.75} />
          </button>
        </div>

        {!d.product && !d.notFound && (
          <div className="kix-quickadd-loading" aria-busy="true" aria-label="Loading options">
            Loading colors and sizes…
          </div>
        )}

        {d.notFound && (
          <p className="kix-panel-sub">This sneaker is currently unavailable.</p>
        )}

        {d.product && (
          <div className="kix-quickadd-body">
            {d.optionGroups.map((group) => {
              const selectedChoice = group.choices.find((c) => c.selected);
              return (
                <fieldset key={group.id} className="kix-quickadd-group">
                  <legend className="kix-quickadd-legend">
                    {group.name}
                    {selectedChoice ? `: ${selectedChoice.name}` : ''}
                  </legend>

                  {group.isColor ? (
                    <div className="kix-quickadd-swatches">
                      {group.choices.map((choice) => {
                        const unavailable = !choice.inStock || !choice.exists;
                        return (
                          <ColorDot
                            key={choice.choiceId}
                            color={choice.colorCode || '#111111'}
                            label={unavailable ? `${choice.name} (unavailable)` : choice.name}
                            title={unavailable ? `${choice.name} (unavailable)` : choice.name}
                            active={choice.selected}
                            disabled={unavailable}
                            onClick={() => d.selectOption(group.id, choice.choiceId)}
                          />
                        );
                      })}
                    </div>
                  ) : (
                    <div className="kix-quickadd-sizes">
                      {group.choices.map((choice) => {
                        const unavailable = !choice.inStock || !choice.exists;
                        return (
                          <SizeChip
                            key={choice.choiceId}
                            active={choice.selected}
                            disabled={unavailable}
                            onClick={() => d.selectOption(group.id, choice.choiceId)}
                          >
                            {choice.name}
                          </SizeChip>
                        );
                      })}
                    </div>
                  )}
                </fieldset>
              );
            })}

            {textModifiers.map((mod) => {
              const val = d.modifierValues[mod.key] ?? '';
              return (
                <div key={mod.key} className="kix-field">
                  <label className="kix-field-label" htmlFor={`quickadd-mod-${mod.key}`}>
                    {mod.title}
                    {mod.mandatory ? ' *' : ' (optional)'}
                  </label>
                  <Input
                    id={`quickadd-mod-${mod.key}`}
                    type="text"
                    value={val}
                    maxLength={mod.maxChars ?? undefined}
                    placeholder="Optional design code"
                    onChange={(e) => d.setModifier(mod.key, e.target.value)}
                  />
                </div>
              );
            })}

            {d.blockedReason && !d.canAdd && (
              <p className="kix-quickadd-hint">{d.blockedReason}</p>
            )}

            {d.error && (
              <p className="kix-field-error" role="alert">
                {d.error}
              </p>
            )}

            <Button
              variant="primary"
              showChevron={false}
              disabled={!d.canAdd || d.adding}
              loading={d.adding}
              loadingLabel="Adding to bag..."
              onClick={() => void handleAdd().catch(() => {})}
            >
              Add to Bag
            </Button>
          </div>
        )}
      </section>
    </div>
  );
}
