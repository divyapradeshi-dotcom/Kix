import React from 'react';
import { Trash2, X } from 'lucide-react';
import type { Cart } from '../../../wix/storefront/types';
import { Button } from './Button';
import { QuantityStepper } from './QuantityStepper';

export interface CartPreviewDrawerProps {
  open: boolean;
  cart: Cart;
  onClose: () => void;
  onUpdateQty: (lineItemId: string, qty: number) => void;
  onRemoveLine: (lineItemId: string) => void;
  onCheckout: () => void;
}

/** Slide-over bag drawer shaped around Wix storefront Cart and CartLine DTOs. */
export function CartPreviewDrawer({
  open,
  cart,
  onClose,
  onUpdateQty,
  onRemoveLine,
  onCheckout,
}: CartPreviewDrawerProps) {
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
            cart.lines.map((line) => (
              <div key={line.lineItemId} className="kix-cart-line">
                <img
                  src={line.imageUrl}
                  alt={line.productName}
                  className="kix-cart-thumb"
                />
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', minWidth: 0 }}>
                  <div className="home-section-head">
                    <span className="kix-product-name" style={{ margin: 0 }}>
                      {line.productName}
                    </span>
                    <button
                      type="button"
                      className="kix-input-action"
                      aria-label={`Remove ${line.productName}`}
                      onClick={() => onRemoveLine(line.lineItemId)}
                    >
                      <Trash2 size={14} strokeWidth={1.75} />
                    </button>
                  </div>
                  <div className="kix-product-price">
                    <span>{line.linePrice}</span>
                  </div>
                  <div style={{ maxWidth: '124px' }}>
                    <QuantityStepper
                      value={line.quantity}
                      min={1}
                      max={10}
                      onChange={(next) => onUpdateQty(line.lineItemId, next)}
                    />
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: '14px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div className="home-section-head">
            <span style={{ fontSize: '13px', fontWeight: 600 }}>Subtotal</span>
            <span style={{ fontSize: '15px', fontWeight: 700 }}>{cart.subtotal}</span>
          </div>
          <Button
            variant="primary"
            disabled={cart.lines.length === 0}
            onClick={onCheckout}
          >
            Checkout
          </Button>
        </div>
      </aside>
    </div>
  );
}
