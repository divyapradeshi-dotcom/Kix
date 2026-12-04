import React, { useEffect, useRef, useState } from 'react';
import { Tag, Trash2, X } from 'lucide-react';
import { imgAttrs } from '../../../wix/media';
import type { Cart } from '../../../wix/storefront/types';
import { Button } from './Button';
import { Input } from './Input';
import { QuantityStepper } from './QuantityStepper';

export interface CartPreviewDrawerProps {
  open: boolean;
  cart: Cart;
  busy?: boolean;
  error?: string | null;
  onClose: () => void;
  onUpdateQty: (lineItemId: string, qty: number) => void;
  onRemoveLine: (lineItemId: string) => void;
  onApplyCoupon?: (code: string) => Promise<void> | void;
  onRemoveCoupon?: () => Promise<void> | void;
  onSetNote?: (note: string) => Promise<void> | void;
  onCheckout: () => void;
}

/** Slide-over bag drawer shaped around Wix storefront Cart and CartLine DTOs. */
export function CartPreviewDrawer({
  open,
  cart,
  busy = false,
  error = null,
  onClose,
  onUpdateQty,
  onRemoveLine,
  onApplyCoupon,
  onRemoveCoupon,
  onSetNote,
  onCheckout,
}: CartPreviewDrawerProps) {
  const [couponCode, setCouponCode] = useState('');
  const [couponOpen, setCouponOpen] = useState(false);
  const [noteDraft, setNoteDraft] = useState<string | null>(null);
  const panelRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open) return;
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
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="kix-cart-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside
        ref={panelRef}
        tabIndex={-1}
        className="kix-cart-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Shopping Bag"
      >
        <div className="home-section-head">
          <h2 className="kix-panel-title">Your Bag ({cart.itemCount})</h2>
          <button
            type="button"
            className="kix-header-icon-btn"
            aria-label="Close bag"
            onClick={onClose}
          >
            <X size={18} strokeWidth={1.75} />
          </button>
        </div>

        <div className="kix-cart-lines">
          {cart.lines.length === 0 ? (
            <p className="kix-panel-sub">
              Your bag is empty. Tap the bag icon on any shoe to add it here.
            </p>
          ) : (
            cart.lines.map((line) => {
              const img = line.imageUrl ? imgAttrs(line.imageUrl, '64px') : null;
              const maxQty = line.availableQuantity ?? 99;
              return (
                <div key={line.lineItemId} className="kix-cart-line">
                  {img && 'src' in img ? (
                    <img {...img} alt={line.productName} className="kix-cart-thumb" />
                  ) : (
                    <div className="kix-cart-thumb" aria-hidden="true" />
                  )}
                  <div className="kix-cart-line-body">
                    <div className="home-section-head">
                      <span className="kix-product-name" style={{ margin: 0 }}>
                        {line.productName}
                      </span>
                      <button
                        type="button"
                        className="kix-input-action"
                        aria-label={`Remove ${line.productName}`}
                        disabled={busy}
                        onClick={() => onRemoveLine(line.lineItemId)}
                      >
                        <Trash2 size={14} strokeWidth={1.75} />
                      </button>
                    </div>
                    {line.descriptionLines.length > 0 && (
                      <p className="kix-cart-line-meta">{line.descriptionLines.join(' · ')}</p>
                    )}
                    <div className="kix-product-price">
                      <span>{line.linePrice}</span>
                      {line.compareAtLinePrice && (
                        <span className="kix-product-compare">{line.compareAtLinePrice}</span>
                      )}
                    </div>
                    <div style={{ maxWidth: '124px' }}>
                      <QuantityStepper
                        value={line.quantity}
                        min={1}
                        max={maxQty}
                        onChange={(next) => {
                          if (!busy) onUpdateQty(line.lineItemId, next);
                        }}
                      />
                    </div>
                  </div>
                </div>
              );
            })
          )}

          {cart.lines.length > 0 && (onApplyCoupon || onSetNote) && (
            <div className="kix-cart-extras">
              {onApplyCoupon && (
                cart.coupon ? (
                  <div className="kix-cart-summary-row">
                    <span className="kix-cart-coupon-pill">
                      <Tag size={13} strokeWidth={2} aria-hidden="true" />
                      <span>{cart.coupon.code} applied</span>
                    </span>
                    {onRemoveCoupon && (
                      <button
                        type="button"
                        className="kix-inline-link"
                        disabled={busy}
                        onClick={() => void Promise.resolve(onRemoveCoupon()).catch(() => {})}
                      >
                        Remove
                      </button>
                    )}
                  </div>
                ) : couponOpen ? (
                  <form
                    className="kix-cart-coupon-form"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!couponCode.trim()) return;
                      void Promise.resolve(onApplyCoupon(couponCode.trim()))
                        .then(() => {
                          setCouponCode('');
                          setCouponOpen(false);
                        })
                        .catch(() => {});
                    }}
                  >
                    <Input
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value)}
                      placeholder="Promo code"
                      aria-label="Promo code"
                      disabled={busy}
                    />
                    <Button
                      type="submit"
                      variant="primary"
                      showChevron={false}
                      className="kix-btn--compact"
                      disabled={busy || !couponCode.trim()}
                    >
                      Apply
                    </Button>
                  </form>
                ) : (
                  <button
                    type="button"
                    className="kix-inline-link"
                    style={{ alignSelf: 'flex-start' }}
                    onClick={() => setCouponOpen(true)}
                  >
                    Have a promo code?
                  </button>
                )
              )}

              {onSetNote && (
                <label className="kix-field">
                  <span className="kix-field-label">Order note</span>
                  <textarea
                    rows={2}
                    className="kix-cart-note-input"
                    placeholder="Optional note for your order"
                    value={noteDraft ?? cart.note}
                    disabled={busy}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    onBlur={() => {
                      if (noteDraft !== null) {
                        void Promise.resolve(onSetNote(noteDraft))
                          .then(() => setNoteDraft(null))
                          .catch(() => {});
                      }
                    }}
                  />
                </label>
              )}
            </div>
          )}
        </div>

        <div className="kix-cart-footer">
          <div className="kix-cart-summary-row">
            <span className="kix-cart-summary-label">Subtotal</span>
            <span className="kix-cart-summary-value">{cart.subtotal}</span>
          </div>
          {cart.discounts.map((d, idx) => (
            <div key={`${d.name}-${idx}`} className="kix-cart-summary-row">
              <span className="kix-cart-summary-label">{d.name || 'Discount'}</span>
              <span className="kix-cart-summary-discount">−{d.amount}</span>
            </div>
          ))}
          <div className="kix-cart-summary-row kix-cart-summary-row--total">
            <span>Total</span>
            <span>{cart.total}</span>
          </div>
          <p className="kix-cart-checkout-note">
            Shipping and taxes are calculated at checkout.
          </p>
          {error && (
            <p className="kix-field-error" role="alert">
              {error}
            </p>
          )}
          <Button
            variant="primary"
            disabled={busy || cart.lines.length === 0}
            loading={busy}
            loadingLabel="Updating..."
            onClick={onCheckout}
          >
            Checkout
          </Button>
          <a
            href="/cart"
            className="kix-inline-link"
            style={{ alignSelf: 'center', marginTop: '4px' }}
          >
            View full cart
          </a>
        </div>
      </aside>
    </div>
  );
}
