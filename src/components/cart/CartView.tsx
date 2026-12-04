import React, { useState } from 'react';
import { ArrowRight, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import {
  HOME_FOOTER_COLUMNS,
  HOME_TILE_BACKGROUNDS,
  NAV_ITEMS,
} from '../../data/mock';
import type { NavHrefs } from '../../data/nav';
import { useCart } from '../../hooks/storefront/useCart';
import { useMember } from '../../hooks/members/useMember';
import { track } from '../../scripts/analytics';
import { imgAttrs } from '../../wix/media';
import type { CartLine, ProductSummary } from '../../wix/storefront/types';
import { QuickAddModal } from '../home/QuickAddModal';
import {
  Button,
  Input,
  ProductCard,
  QuantityStepper,
  SiteFooter,
  SiteHeader,
} from '../ui/react';

export interface CartViewProps {
  recommendations: ProductSummary[];
  navHrefs: NavHrefs;
}

const FALLBACK_TILES = ['var(--tile-sand)', 'var(--tile-mint)', 'var(--tile-lilac)', 'var(--tile-peach)'];

function resolveTileBackground(line: CartLine, index: number): string {
  const slugMatch = /\/products\/([^/?#]+)/i.exec(line.productUrl || '');
  const slug = slugMatch?.[1] ? decodeURIComponent(slugMatch[1]) : '';
  if (slug && HOME_TILE_BACKGROUNDS[slug]) {
    return HOME_TILE_BACKGROUNDS[slug];
  }
  return FALLBACK_TILES[index % FALLBACK_TILES.length];
}

function splitDesignLines(descriptionLines: string[]): {
  details: string[];
  designCode: string | null;
} {
  const details: string[] = [];
  let designCode: string | null = null;
  for (const entry of descriptionLines) {
    const match = /^design\s*code\s*:\s*(.+)$/i.exec(entry.trim());
    if (match) {
      designCode = match[1].trim();
    } else if (entry.trim()) {
      details.push(entry.trim());
    }
  }
  return { details, designCode };
}

/** Full-page shopping cart matching wix-cart.png, backed by Wix eCom Cart V2 & hosted checkout. */
export function CartView({ recommendations, navHrefs }: CartViewProps) {
  const { loggedIn } = useMember();
  const {
    cart,
    busy,
    error,
    updateQuantity,
    removeLine,
    applyCoupon,
    removeCoupon,
    checkout,
  } = useCart();

  const [promoInput, setPromoInput] = useState('');
  const [promoBusy, setPromoBusy] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [checkingOut, setCheckingOut] = useState(false);
  const [quickAddProduct, setQuickAddProduct] = useState<ProductSummary | null>(null);

  const activeError = localError || error;
  const itemCount = cart?.itemCount ?? 0;

  function handleSelectNav(item: string) {
    if (item === 'MEN') window.location.href = navHrefs.MEN;
    else if (item === 'WOMEN') window.location.href = navHrefs.WOMEN;
    else if (item === 'KIDS') window.location.href = navHrefs.KIDS;
    else if (item === 'MEMBERSHIP') window.location.href = '/account';
    else window.location.href = '/shop';
  }

  async function handleApplyPromo(e: React.FormEvent) {
    e.preventDefault();
    const code = promoInput.trim();
    if (!code || promoBusy || busy) return;
    setLocalError(null);
    setPromoBusy(true);
    try {
      await applyCoupon(code);
      setPromoInput('');
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Could not apply promo code.');
    } finally {
      setPromoBusy(false);
    }
  }

  async function handleRemovePromo() {
    if (promoBusy || busy) return;
    setLocalError(null);
    setPromoBusy(true);
    try {
      await removeCoupon();
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Could not remove promo code.');
    } finally {
      setPromoBusy(false);
    }
  }

  async function handleCheckout() {
    if (checkingOut || busy || !cart || cart.lines.length === 0) return;
    setLocalError(null);
    setCheckingOut(true);
    track(
      'checkout_started',
      {
        item_count: cart.itemCount,
        has_coupon: Boolean(cart.coupon),
      },
      { immediate: true },
    );
    try {
      await checkout();
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Could not start checkout. Please try again.');
      setCheckingOut(false);
    }
  }

  return (
    <div className="kix-cart-page">
      <SiteHeader
        navItems={NAV_ITEMS}
        activeNav=""
        bagCount={itemCount}
        onSelectNav={handleSelectNav}
        onOpenBag={() => {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenProfile={() => {
          window.location.href = loggedIn ? '/account' : '/sign-in';
        }}
        onBrandClick={() => {
          window.location.href = '/';
        }}
      />

      <main className="kix-cart-main">
        <div className="kix-cart-header">
          <div>
            <h1 className="kix-cart-title">Your Cart</h1>
            <p className="kix-cart-count">
              {!cart
                ? 'Loading your bag…'
                : `${itemCount} ${itemCount === 1 ? 'Item' : 'Items'}`}
            </p>
          </div>
          <a href="/shop" className="kix-cart-continue">
            <span>Continue Shopping</span>
            <ArrowRight size={16} strokeWidth={1.8} aria-hidden="true" />
          </a>
        </div>

        {activeError && (
          <div className="kix-cart-alert" role="alert">
            <span>{activeError}</span>
          </div>
        )}

        {!cart ? (
          <div className="kix-cart-empty" aria-busy="true">
            <p className="kix-panel-sub">Loading your cart…</p>
          </div>
        ) : cart.lines.length === 0 ? (
          <div className="kix-cart-empty">
            <div className="kix-cart-empty-icon" aria-hidden="true">
              <ShoppingBag size={28} strokeWidth={1.6} />
            </div>
            <h2 className="kix-cart-empty-title">Your bag is empty</h2>
            <p className="kix-panel-sub">
              Pick a pair from the collection or customize a shoe in 3D to get started.
            </p>
            <Button
              variant="primary"
              showChevron={false}
              onClick={() => {
                window.location.href = '/shop';
              }}
            >
              Shop Sneakers
            </Button>
          </div>
        ) : (
          <div className="kix-cart-layout">
            <section className="kix-cart-items" aria-label="Cart items">
              {cart.lines.map((line, index) => {
                const img = line.imageUrl ? imgAttrs(line.imageUrl, '140px') : null;
                const tileBg = resolveTileBackground(line, index);
                const maxQty = line.availableQuantity ?? 99;
                const { details, designCode } = splitDesignLines(line.descriptionLines);

                return (
                  <article key={line.lineItemId} className="kix-cart-item-card">
                    <div
                      className="kix-cart-item-thumb"
                      style={{ backgroundColor: tileBg }}
                    >
                      {img && 'src' in img ? (
                        <img {...img} alt={line.productName} className="kix-cart-item-img" />
                      ) : (
                        <div className="kix-cart-item-placeholder" aria-hidden="true" />
                      )}
                    </div>

                    <div className="kix-cart-item-content">
                      <div className="kix-cart-item-top">
                        <div>
                          <h2 className="kix-cart-item-name">
                            {line.productUrl ? (
                              <a href={line.productUrl} className="kix-cart-item-link">
                                {line.productName}
                              </a>
                            ) : (
                              line.productName
                            )}
                          </h2>
                          {details.length > 0 && (
                            <p className="kix-cart-item-meta">{details.join(' · ')}</p>
                          )}
                          {designCode && (
                            <p className="kix-cart-design-code">
                              <span className="kix-cart-design-badge">Custom</span>
                              <span>Design Code: {designCode}</span>
                            </p>
                          )}
                          {line.subscription && (
                            <p className="kix-cart-item-meta">{line.subscription}</p>
                          )}
                          {line.status !== 'IN_STOCK' && (
                            <p className="kix-field-error">
                              Unavailable ({line.status.toLowerCase().replace(/_/g, ' ')})
                            </p>
                          )}
                        </div>

                        <div className="kix-cart-item-prices">
                          <span className="kix-cart-item-price">{line.linePrice}</span>
                          {line.compareAtLinePrice && (
                            <span className="kix-cart-item-compare">{line.compareAtLinePrice}</span>
                          )}
                        </div>
                      </div>

                      <div className="kix-cart-item-actions">
                        <QuantityStepper
                          value={line.quantity}
                          min={1}
                          max={maxQty}
                          onChange={(qty) => {
                            if (busy) return;
                            setLocalError(null);
                            void updateQuantity(line.lineItemId, qty).catch(() => {});
                          }}
                        />
                        <button
                          type="button"
                          className="kix-cart-remove-btn"
                          disabled={busy}
                          onClick={() => {
                            setLocalError(null);
                            void removeLine(line.lineItemId).catch(() => {});
                          }}
                        >
                          <Trash2 size={15} strokeWidth={1.75} aria-hidden="true" />
                          <span>Remove</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </section>

            <aside className="kix-cart-sidebar" aria-label="Order summary">
              <div className="kix-cart-box">
                <h2 className="kix-cart-box-title">Order Summary</h2>

                <div className="kix-cart-summary-list">
                  <div className="kix-cart-summary-line">
                    <span>
                      Subtotal ({itemCount} {itemCount === 1 ? 'item' : 'items'})
                    </span>
                    <span className="kix-cart-summary-strong">{cart.subtotal}</span>
                  </div>

                  <div className="kix-cart-summary-line">
                    <span>Shipping</span>
                    <span className="kix-cart-summary-muted">Calculated at checkout</span>
                  </div>

                  {cart.discount && (
                    <div className="kix-cart-summary-line">
                      <span>Discount</span>
                      <span className="kix-cart-summary-discount">− {cart.discount}</span>
                    </div>
                  )}

                  {cart.discounts.map((d, idx) => (
                    <div key={`${d.name}-${idx}`} className="kix-cart-summary-line">
                      <span>{d.name || 'Promo discount'}</span>
                      <span className="kix-cart-summary-discount">− {d.amount}</span>
                    </div>
                  ))}

                  {cart.fees.map((f, idx) => (
                    <div key={`${f.name}-${idx}`} className="kix-cart-summary-line">
                      <span>{f.name || 'Fee'}</span>
                      <span>{f.amount}</span>
                    </div>
                  ))}

                  {cart.taxes.map((t, idx) => (
                    <div key={`${t.name}-${idx}`} className="kix-cart-summary-line">
                      <span>{t.name || 'Tax'}</span>
                      <span>{t.amount}</span>
                    </div>
                  ))}
                </div>

                <div className="kix-cart-total-row">
                  <span>Total</span>
                  <span>{cart.total}</span>
                </div>

                <Button
                  variant="primary"
                  showChevron={false}
                  className="kix-cart-checkout-btn"
                  disabled={busy || checkingOut || cart.lines.length === 0}
                  loading={checkingOut}
                  loadingLabel="Redirecting…"
                  onClick={() => void handleCheckout()}
                >
                  Checkout
                </Button>
              </div>

              <div className="kix-cart-box">
                <h2 className="kix-cart-promo-title">Promo Code</h2>
                <form className="kix-cart-promo-form" onSubmit={(e) => void handleApplyPromo(e)}>
                  <Input
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="Enter promo code"
                    aria-label="Promo code"
                    disabled={busy || promoBusy}
                  />
                  <Button
                    type="submit"
                    variant="primary"
                    showChevron={false}
                    className="kix-cart-apply-btn"
                    disabled={busy || promoBusy || !promoInput.trim()}
                    loading={promoBusy}
                    loadingLabel="…"
                  >
                    Apply
                  </Button>
                </form>

                {cart.coupon && (
                  <div className="kix-cart-coupon-applied">
                    <span className="kix-cart-coupon-tag">
                      <Tag size={14} strokeWidth={1.8} aria-hidden="true" />
                      <span>{cart.coupon.code} applied</span>
                    </span>
                    <button
                      type="button"
                      className="kix-cart-coupon-remove"
                      aria-label={`Remove promo code ${cart.coupon.code}`}
                      disabled={busy || promoBusy}
                      onClick={() => void handleRemovePromo()}
                    >
                      <X size={14} strokeWidth={1.8} />
                    </button>
                  </div>
                )}
              </div>
            </aside>
          </div>
        )}

        {recommendations.length > 0 && (
          <section className="kix-cart-recs" aria-labelledby="cart-recs-heading">
            <div className="kix-cart-recs-head">
              <h2 id="cart-recs-heading" className="kix-cart-recs-title">
                You Might Also Like
              </h2>
              <a href="/shop" className="kix-cart-continue">
                <span>View All</span>
                <ArrowRight size={16} strokeWidth={1.8} aria-hidden="true" />
              </a>
            </div>
            <div className="kix-cart-recs-grid">
              {recommendations.map((item) => (
                <ProductCard
                  key={item.id}
                  product={item}
                  showRating={false}
                  tileBg={HOME_TILE_BACKGROUNDS[item.slug]}
                  onSelect={() => {
                    window.location.href = `/products/${encodeURIComponent(item.slug)}`;
                  }}
                  onAddToBag={() => setQuickAddProduct(item)}
                />
              ))}
            </div>
          </section>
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

      {quickAddProduct && (
        <QuickAddModal
          product={quickAddProduct}
          section="related"
          onClose={() => setQuickAddProduct(null)}
          onAdded={() => {
            setQuickAddProduct(null);
          }}
        />
      )}
    </div>
  );
}
