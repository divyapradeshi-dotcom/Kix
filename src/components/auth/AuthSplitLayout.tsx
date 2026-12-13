import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { INITIAL_HOME_CART, NAV_ITEMS } from '../../data/mock';
import { useMember } from '../../hooks/members/useMember';
import { useCart } from '../../hooks/storefront/useCart';
import { CartPreviewDrawer, SiteHeader } from '../ui/react';

export interface AuthAlertState {
  tone: 'error' | 'success' | 'info';
  message: string;
}

export interface AuthSplitLayoutProps {
  heroTitle: React.ReactNode;
  heroSubtitle: React.ReactNode;
  heroImageUrl: string;
  heroImageAlt: string;
  heroTone?: 'warm' | 'cool';
  cardTitle: string;
  alert?: AuthAlertState | null;
  onDismissAlert?: () => void;
  toast?: string | null;
  children: React.ReactNode;
}

/** Shared two-column auth page shell using SiteHeader, CartPreviewDrawer, and editorial hero. */
export function AuthSplitLayout({
  heroTitle,
  heroSubtitle,
  heroImageUrl,
  heroImageAlt,
  heroTone = 'warm',
  cardTitle,
  alert,
  onDismissAlert,
  toast,
  children,
}: AuthSplitLayoutProps) {
  const { loggedIn } = useMember();
  const {
    cart: liveCart,
    busy: cartBusy,
    error: cartError,
    updateQuantity,
    removeLine,
    applyCoupon,
    removeCoupon,
    setNote,
    checkout,
  } = useCart();
  const [cartOpen, setCartOpen] = useState(false);
  const cart = liveCart ?? INITIAL_HOME_CART;
  const [navNotice, setNavNotice] = useState<string | null>(null);
  const noticeTimer = useRef<number | null>(null);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && cartOpen) {
        setCartOpen(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (noticeTimer.current) {
        window.clearTimeout(noticeTimer.current);
      }
    };
  }, [cartOpen]);

  function showNavNotice(msg: string) {
    setNavNotice(msg);
    if (noticeTimer.current) {
      window.clearTimeout(noticeTimer.current);
    }
    noticeTimer.current = window.setTimeout(() => setNavNotice(null), 2400);
  }

  const activeToast = toast ?? navNotice;

  return (
    <div className="auth-page">
      <SiteHeader
        navItems={NAV_ITEMS}
        activeNav="MEMBERSHIP"
        bagCount={cart.itemCount}
        onSelectNav={(item) => {
          if (item === 'MEMBERSHIP') {
            window.location.href = loggedIn ? '/account' : '/sign-in';
            return;
          }
          window.location.href = '/shop';
        }}
        onOpenBag={() => setCartOpen(true)}
        onOpenProfile={() => {
          window.location.href = loggedIn ? '/account' : '/sign-in';
        }}
        onBrandClick={() => {
          window.location.href = '/';
        }}
      />

      <main className="auth-split">
        <section
          className={`auth-hero ${heroTone === 'cool' ? 'auth-hero--cool' : ''}`.trim()}
          aria-label={cardTitle}
        >
          <div className="auth-hero-copy">
            <h1 className="auth-hero-title">{heroTitle}</h1>
            <p className="auth-hero-sub">{heroSubtitle}</p>
          </div>
          <div className="auth-hero-media">
            <img className="auth-hero-img" src={heroImageUrl} alt={heroImageAlt} />
          </div>
        </section>

        <section className="auth-form-pane" aria-labelledby="auth-card-heading">
          <div className="auth-card">
            <h2 id="auth-card-heading" className="auth-card-title">
              {cardTitle}
            </h2>

            {alert && (
              <div
                className={`kix-auth-alert kix-auth-alert--${alert.tone}`}
                role={alert.tone === 'error' ? 'alert' : 'status'}
              >
                <div className="kix-auth-alert-body">
                  <span className="kix-auth-alert-icon" aria-hidden="true">
                    {alert.tone === 'error' && <AlertCircle size={16} strokeWidth={2} />}
                    {alert.tone === 'success' && <CheckCircle2 size={16} strokeWidth={2} />}
                    {alert.tone === 'info' && <Info size={16} strokeWidth={2} />}
                  </span>
                  <span>{alert.message}</span>
                </div>
                {onDismissAlert && (
                  <button
                    type="button"
                    className="kix-auth-alert-close"
                    aria-label="Dismiss message"
                    onClick={onDismissAlert}
                  >
                    <X size={14} strokeWidth={2} />
                  </button>
                )}
              </div>
            )}

            {children}
          </div>
        </section>
      </main>

      <CartPreviewDrawer
        open={cartOpen}
        cart={cart}
        busy={cartBusy}
        error={cartError}
        onClose={() => setCartOpen(false)}
        onUpdateQty={(lineItemId, qty) => {
          void updateQuantity(lineItemId, qty);
        }}
        onRemoveLine={(lineItemId) => {
          void removeLine(lineItemId);
        }}
        onApplyCoupon={applyCoupon}
        onRemoveCoupon={removeCoupon}
        onSetNote={setNote}
        onCheckout={() => {
          if (cart.lines.length === 0) {
            showNavNotice('Add sneakers from the shop to check out');
            return;
          }
          void checkout();
        }}
      />

      {activeToast && (
        <div className="ds-toast" role="status" aria-live="polite">
          <span className="ds-toast-dot" aria-hidden="true" />
          <span>{activeToast}</span>
        </div>
      )}
    </div>
  );
}
