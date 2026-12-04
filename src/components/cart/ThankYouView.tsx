import React, { useEffect } from 'react';
import { HOME_FOOTER_COLUMNS, HOME_TILE_BACKGROUNDS, NAV_ITEMS } from '../../data/mock';
import type { NavHrefs } from '../../data/nav';
import { useCart } from '../../hooks/storefront/useCart';
import { useMember } from '../../hooks/members/useMember';
import { track } from '../../scripts/analytics';
import { imgAttrs } from '../../wix/media';
import { Button, SiteFooter, SiteHeader } from '../ui/react';

export interface ThankYouOrderLine {
  id: string;
  productName: string;
  slug: string;
  imageUrl: string;
  colorLabel: string;
  sizeLabel: string;
  otherDetails: string[];
  quantity: number;
  totalPrice: string;
  designCode: string | null;
  designColors: string[];
}

export interface ThankYouOrder {
  id: string;
  number: string;
  paymentStatus: string;
  status: string;
  itemCount: number;
  subtotal: string;
  shipping: string;
  discount: string;
  tax: string;
  total: string;
  lines: ThankYouOrderLine[];
}

export interface ThankYouViewProps {
  order: ThankYouOrder | null;
  navHrefs: NavHrefs;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Order confirmation page matching the Kix Thank You layout with live order & summary details. */
export function ThankYouView({ order, navHrefs }: ThankYouViewProps) {
  const { loggedIn } = useMember();
  const { cart } = useCart();

  function handleSelectNav(item: string) {
    if (item === 'MEN') window.location.href = navHrefs.MEN;
    else if (item === 'WOMEN') window.location.href = navHrefs.WOMEN;
    else if (item === 'KIDS') window.location.href = navHrefs.KIDS;
    else if (item === 'MEMBERSHIP') window.location.href = '/account';
    else window.location.href = '/shop';
  }

  useEffect(() => {
    track('thank_you_viewed', { source: 'hosted_checkout' });
  }, []);

  const isPaid = order?.paymentStatus === 'PAID';
  const statusCopy = order
    ? isPaid
      ? "We've got your order and your payment is confirmed. We'll email you your receipt shortly."
      : "We've got your order. Payment is still processing, and we'll email you once it's through."
    : "We've got your order. Check your email for your receipt or view your order history in your account.";

  return (
    <div className="kix-cart-page">
      <SiteHeader
        navItems={NAV_ITEMS}
        activeNav=""
        bagCount={cart?.itemCount ?? 0}
        onSelectNav={handleSelectNav}
        onOpenBag={() => {
          window.location.href = '/cart';
        }}
        onOpenProfile={() => {
          window.location.href = loggedIn ? '/account' : '/sign-in';
        }}
        onBrandClick={() => {
          window.location.href = '/';
        }}
      />

      <main className="kix-cart-main">
        <div className="kix-ty-header">
          <h1 className="kix-cart-title">Thank You</h1>
          {order?.number && (
            <p className="kix-ty-order-num">Order #{order.number}</p>
          )}
          <p className="kix-ty-status-copy">{statusCopy}</p>
        </div>

        {order ? (
          <div className="kix-cart-layout">
            <section className="kix-ty-items" aria-label="Ordered items">
              {order.lines.map((line) => {
                const img = line.imageUrl ? imgAttrs(line.imageUrl, '120px') : null;
                const tileBg =
                  (line.slug && HOME_TILE_BACKGROUNDS[line.slug]) || 'var(--tile-sand)';
                const metaParts: string[] = [];
                if (line.sizeLabel) metaParts.push(`Size: ${line.sizeLabel}`);
                metaParts.push(`Qty ${line.quantity}`);

                const openDesignHref = line.slug
                  ? line.designCode && UUID_RE.test(line.designCode)
                    ? `/products/${encodeURIComponent(line.slug)}?design=${encodeURIComponent(line.designCode)}`
                    : `/products/${encodeURIComponent(line.slug)}`
                  : '';

                return (
                  <article key={line.id} className="kix-ty-item">
                    <div
                      className="kix-ty-item-thumb"
                      style={{ backgroundColor: tileBg }}
                    >
                      {img && 'src' in img ? (
                        <img {...img} alt={line.productName} className="kix-cart-item-img" />
                      ) : (
                        <div className="kix-cart-item-placeholder" aria-hidden="true" />
                      )}
                    </div>

                    <div className="kix-ty-item-body">
                      <div className="kix-ty-item-row">
                        <div>
                          <h2 className="kix-cart-item-name">{line.productName}</h2>
                          {line.colorLabel && (
                            <p className="kix-cart-item-meta">{line.colorLabel}</p>
                          )}
                          <p className="kix-cart-item-meta">{metaParts.join(' · ')}</p>
                          {line.otherDetails.length > 0 && (
                            <p className="kix-cart-item-meta">
                              {line.otherDetails.join(' · ')}
                            </p>
                          )}
                          {line.designCode && (
                            <div className="kix-ty-design-row">
                              <span>
                                Design <strong>{line.designCode}</strong>
                              </span>
                              {line.designColors.length > 0 && (
                                <span className="kix-ty-design-dots" aria-hidden="true">
                                  {line.designColors.map((hex, i) => (
                                    <span
                                      key={`${hex}-${i}`}
                                      className="kix-ty-design-dot"
                                      style={{ backgroundColor: hex }}
                                    />
                                  ))}
                                </span>
                              )}
                              {openDesignHref && (
                                <a href={openDesignHref} className="kix-ty-open-design">
                                  Open design
                                </a>
                              )}
                            </div>
                          )}
                        </div>

                        <span className="kix-cart-item-price">{line.totalPrice}</span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </section>

            <aside className="kix-cart-sidebar" aria-label="Order summary">
              <div className="kix-cart-box">
                <h2 className="kix-cart-box-title">Summary</h2>

                <div className="kix-cart-summary-list">
                  <div className="kix-cart-summary-line">
                    <span>
                      Subtotal ({order.itemCount} {order.itemCount === 1 ? 'item' : 'items'})
                    </span>
                    <span className="kix-cart-summary-strong">{order.subtotal}</span>
                  </div>

                  <div className="kix-cart-summary-line">
                    <span>Shipping</span>
                    <span className="kix-cart-summary-strong">{order.shipping}</span>
                  </div>

                  {order.discount && (
                    <div className="kix-cart-summary-line">
                      <span>Discount</span>
                      <span className="kix-cart-summary-discount">− {order.discount}</span>
                    </div>
                  )}

                  {order.tax && (
                    <div className="kix-cart-summary-line">
                      <span>Tax</span>
                      <span className="kix-cart-summary-strong">{order.tax}</span>
                    </div>
                  )}
                </div>

                <div className="kix-cart-total-row">
                  <span>Total</span>
                  <span>{order.total}</span>
                </div>

                <div className="kix-ty-summary-actions">
                  <Button
                    variant="primary"
                    showChevron={false}
                    className="kix-cart-checkout-btn"
                    onClick={() => {
                      window.location.href = '/shop';
                    }}
                  >
                    Continue Shopping
                  </Button>
                  <Button
                    variant="secondary"
                    showChevron={false}
                    className="kix-ty-orders-btn"
                    onClick={() => {
                      window.location.href = '/account';
                    }}
                  >
                    View your orders
                  </Button>
                </div>
              </div>
            </aside>
          </div>
        ) : (
          <div className="kix-ty-fallback-actions">
            <Button
              variant="primary"
              showChevron={false}
              onClick={() => {
                window.location.href = '/shop';
              }}
            >
              Continue Shopping
            </Button>
            <Button
              variant="secondary"
              showChevron={false}
              onClick={() => {
                window.location.href = '/account';
              }}
            >
              View your orders
            </Button>
          </div>
        )}
      </main>

      <SiteFooter
        columns={HOME_FOOTER_COLUMNS}
        onLinkClick={(label, slug) => {
          if (slug === 'design-system') {
            window.location.href = '/design-system';
            return;
          }
          if (label === 'Men') window.location.href = navHrefs.MEN;
          else if (label === 'Women') window.location.href = navHrefs.WOMEN;
          else if (label === 'Kids') window.location.href = navHrefs.KIDS;
          else window.location.href = '/shop';
        }}
        onSubscribe={() => {}}
        onSocialClick={() => {}}
      />
    </div>
  );
}
