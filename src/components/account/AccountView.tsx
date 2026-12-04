import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, LogOut, Package, Palette, Trash2, X } from 'lucide-react';
import { HOME_FOOTER_COLUMNS, INITIAL_HOME_CART, NAV_ITEMS } from '../../data/mock';
import { track } from '../../scripts/analytics';
import { useCart } from '../../hooks/storefront/useCart';
import { useMember } from '../../hooks/members/useMember';
import { consumePendingProfileName } from '../../wix/members/helpers';
import {
  deleteSavedDesign,
  listMyDesigns,
  type SavedDesign,
} from '../../wix/storefront/saved-designs';
import type { MemberOrderSummary } from '../../pages/api/members/orders';
import { Button, CartPreviewDrawer, Input, SiteFooter, SiteHeader } from '../ui/react';
import { buildCustomSwatchGradient } from '../product/customizer-utils';
import type { AuthAlertState } from '../auth/AuthSplitLayout';

interface ProfileErrors {
  firstName?: string;
  lastName?: string;
}

/** Simple Kix member account page with auth gate, profile details, editable name, and sign out. */
export function AccountView() {
  const { member, loggedIn, loading, error: storeError, updateProfile, logout } = useMember();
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

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [errors, setErrors] = useState<ProfileErrors>({});
  const [saving, setSaving] = useState(false);
  const [alert, setAlert] = useState<AuthAlertState | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const cart = liveCart ?? INITIAL_HOME_CART;
  const [toast, setToast] = useState<string | null>(null);
  const [savedDesigns, setSavedDesigns] = useState<SavedDesign[]>([]);
  const [designsLoading, setDesignsLoading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [orders, setOrders] = useState<MemberOrderSummary[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState<string | null>(null);

  const syncedPending = useRef(false);
  const toastTimer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!member) return;
    setFirstName(member.firstName);
    setLastName(member.lastName);
  }, [member?.firstName, member?.lastName, member?.id]);

  useEffect(() => {
    if (loading || !loggedIn || syncedPending.current) return;
    const pending = consumePendingProfileName();
    if (!pending) return;

    syncedPending.current = true;
    setFirstName(pending.firstName);
    setLastName(pending.lastName);
    setSaving(true);

    void updateProfile(pending)
      .then((res) => {
        if (res.ok) {
          setAlert({
            tone: 'success',
            message: `Welcome to Kix, ${pending.firstName}! Your account is ready.`,
          });
        }
      })
      .finally(() => setSaving(false));
  }, [loading, loggedIn]);

  useEffect(() => {
    if (!loggedIn || !member?.id) {
      setSavedDesigns([]);
      return;
    }
    let cancelled = false;
    setDesignsLoading(true);
    void listMyDesigns(member.id)
      .then((items) => {
        if (!cancelled) setSavedDesigns(items);
      })
      .catch(() => {
        /* non-blocking */
      })
      .finally(() => {
        if (!cancelled) setDesignsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [loggedIn, member?.id]);

  useEffect(() => {
    if (!loggedIn || !member?.id) {
      setOrders([]);
      setOrdersError(null);
      return;
    }
    let cancelled = false;
    setOrdersLoading(true);
    setOrdersError(null);
    void fetch('/api/members/orders')
      .then(async (res) => {
        const data = (await res.json()) as { orders?: MemberOrderSummary[]; error?: string };
        if (!res.ok) {
          throw new Error(data.error || 'Could not load your orders.');
        }
        if (!cancelled) {
          setOrders(Array.isArray(data.orders) ? data.orders : []);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setOrdersError(err instanceof Error ? err.message : 'Could not load your orders.');
        }
      })
      .finally(() => {
        if (!cancelled) setOrdersLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [loggedIn, member?.id]);

  async function handleDeleteDesign(designId: string) {
    if (deletingId) return;
    setDeletingId(designId);
    try {
      await deleteSavedDesign(designId);
      setSavedDesigns((prev) => prev.filter((item) => item.id !== designId));
      notify('Saved design removed');
    } catch {
      notify('Could not remove saved design');
    } finally {
      setDeletingId(null);
    }
  }

  function notify(message: string) {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;

    const trimmedFirst = firstName.trim();
    const trimmedLast = lastName.trim();
    const nextErrors: ProfileErrors = {};
    if (!trimmedFirst) nextErrors.firstName = 'Enter your first name.';
    if (!trimmedLast) nextErrors.lastName = 'Enter your last name.';
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      setAlert(null);
      return;
    }

    setSaving(true);
    setAlert(null);

    try {
      const res = await updateProfile({ firstName: trimmedFirst, lastName: trimmedLast });
      if (res.ok) {
        track('profile_name_updated', { source: 'account_form' });
        setAlert({ tone: 'success', message: 'Your profile name has been updated.' });
        notify('Profile saved');
        return;
      }
      setAlert({
        tone: 'error',
        message: res.error ?? 'Could not save your profile changes.',
      });
    } catch (err) {
      setAlert({
        tone: 'error',
        message: err instanceof Error ? err.message : 'Could not save your profile changes.',
      });
    } finally {
      setSaving(false);
    }
  }

  const initial = (member?.displayName ?? 'M').trim().slice(0, 1).toUpperCase() || 'M';
  const activeAlert =
    alert ?? (storeError ? { tone: 'error' as const, message: storeError } : null);

  return (
    <div className="account-page">
      <SiteHeader
        navItems={NAV_ITEMS}
        activeNav="MEMBERSHIP"
        bagCount={cart.itemCount}
        onSelectNav={(item) => {
          if (item === 'MEMBERSHIP') {
            window.location.href = '/account';
            return;
          }
          window.location.href = '/';
        }}
        onOpenBag={() => setCartOpen(true)}
        onOpenProfile={() => {
          window.location.href = '/sign-in?returnTo=/account';
        }}
        onBrandClick={() => {
          window.location.href = '/';
        }}
      />

      <main className="account-main">
        <div className="account-head">
          <p className="account-eyebrow">KIX MEMBERSHIP</p>
          <h1 className="account-title">MY ACCOUNT</h1>
        </div>

        <section className="account-card" aria-label="Account details">
          {activeAlert && (
            <div
              className={`kix-auth-alert kix-auth-alert--${activeAlert.tone}`}
              role={activeAlert.tone === 'error' ? 'alert' : 'status'}
            >
              <div className="kix-auth-alert-body">
                <span className="kix-auth-alert-icon" aria-hidden="true">
                  {activeAlert.tone === 'error' && <AlertCircle size={16} strokeWidth={2} />}
                  {activeAlert.tone === 'success' && <CheckCircle2 size={16} strokeWidth={2} />}
                  {activeAlert.tone === 'info' && <Info size={16} strokeWidth={2} />}
                </span>
                <span>{activeAlert.message}</span>
              </div>
              <button
                type="button"
                className="kix-auth-alert-close"
                aria-label="Dismiss message"
                onClick={() => setAlert(null)}
              >
                <X size={14} strokeWidth={2} />
              </button>
            </div>
          )}

          {loading ? (
            <div className="account-skeleton" aria-busy="true" aria-label="Loading account" />
          ) : !loggedIn ? (
            <div className="account-gate">
              <h2 className="account-gate-title">SIGN IN TO VIEW YOUR ACCOUNT</h2>
              <p className="auth-status-copy">
                Sign in with your Kix email or Google account to view and manage your member profile.
              </p>
              <div className="account-gate-actions">
                <a href="/sign-in?returnTo=/account" className="kix-btn kix-btn--primary">
                  SIGN IN
                </a>
                <a href="/create-account?returnTo=/account" className="kix-btn kix-btn--outline">
                  Create account
                </a>
              </div>
            </div>
          ) : (
            <>
              <div className="account-profile-header">
                <div className="account-identity">
                  {member?.photoUrl ? (
                    <img src={member.photoUrl} alt="" className="account-avatar" />
                  ) : (
                    <span className="account-avatar" aria-hidden="true">
                      {initial}
                    </span>
                  )}
                  <div>
                    <h2 className="account-member-name">{member?.displayName ?? 'Kix Member'}</h2>
                    {member?.loginEmail && (
                      <p className="account-member-meta">{member.loginEmail}</p>
                    )}
                    {member?.memberSince && (
                      <p className="account-member-since">Member since {member.memberSince}</p>
                    )}
                  </div>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  showChevron={false}
                  leadingIcon={<LogOut size={15} strokeWidth={1.8} />}
                  onClick={() => void logout('/', { location: 'account' })}
                >
                  Sign out
                </Button>
              </div>

              {!member ? (
                <p className="auth-status-copy">
                  You are signed in, but profile details are unavailable right now.
                </p>
              ) : (
                <form className="account-form" onSubmit={handleSaveProfile} noValidate>
                  <h3 className="account-section-title">Profile details</h3>
                  <div className="account-form-grid">
                    <div className="kix-field">
                      <label className="kix-field-label" htmlFor="account-first-name">
                        First name
                      </label>
                      <Input
                        id="account-first-name"
                        name="firstName"
                        type="text"
                        autoComplete="given-name"
                        placeholder="First name"
                        value={firstName}
                        invalid={Boolean(errors.firstName)}
                        aria-invalid={Boolean(errors.firstName) || undefined}
                        aria-describedby={errors.firstName ? 'account-first-error' : undefined}
                        disabled={saving}
                        onChange={(e) => {
                          setFirstName(e.target.value);
                          if (errors.firstName) setErrors((prev) => ({ ...prev, firstName: undefined }));
                        }}
                      />
                      {errors.firstName && (
                        <p id="account-first-error" className="kix-field-error" role="alert">
                          {errors.firstName}
                        </p>
                      )}
                    </div>

                    <div className="kix-field">
                      <label className="kix-field-label" htmlFor="account-last-name">
                        Last name
                      </label>
                      <Input
                        id="account-last-name"
                        name="lastName"
                        type="text"
                        autoComplete="family-name"
                        placeholder="Last name"
                        value={lastName}
                        invalid={Boolean(errors.lastName)}
                        aria-invalid={Boolean(errors.lastName) || undefined}
                        aria-describedby={errors.lastName ? 'account-last-error' : undefined}
                        disabled={saving}
                        onChange={(e) => {
                          setLastName(e.target.value);
                          if (errors.lastName) setErrors((prev) => ({ ...prev, lastName: undefined }));
                        }}
                      />
                      {errors.lastName && (
                        <p id="account-last-error" className="kix-field-error" role="alert">
                          {errors.lastName}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="account-form-actions">
                    <Button
                      type="submit"
                      variant="primary"
                      showChevron={false}
                      loading={saving}
                      loadingLabel="SAVING..."
                    >
                      SAVE CHANGES
                    </Button>
                  </div>
                </form>
              )}

              <div className="account-designs-section">
                <div className="account-designs-head">
                  <h3 className="account-section-title">Order history</h3>
                  <a href="/shop" className="account-designs-browse">
                    Shop sneakers
                  </a>
                </div>

                {ordersLoading ? (
                  <p className="auth-status-copy">Loading your orders…</p>
                ) : ordersError ? (
                  <p className="kix-field-error" role="alert">
                    {ordersError}
                  </p>
                ) : orders.length === 0 ? (
                  <div className="account-designs-empty">
                    <Package size={20} strokeWidth={1.7} aria-hidden="true" />
                    <p>
                      No orders yet. Once you complete checkout, your orders and custom Design Codes will appear here.
                    </p>
                  </div>
                ) : (
                  <div className="kix-orders-list">
                    {orders.map((order) => {
                      const dateLabel = order.createdDate
                        ? new Date(order.createdDate).toLocaleDateString(undefined, {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                          })
                        : '';
                      const paid = order.paymentStatus === 'PAID';
                      const statusLabel = order.paymentStatus
                        ? order.paymentStatus.replace(/_/g, ' ')
                        : order.status.replace(/_/g, ' ');

                      return (
                        <article key={order.id} className="kix-order-card">
                          <div className="kix-order-head">
                            <div>
                              <span className="kix-order-number">
                                Order #{order.number || order.id.slice(0, 8)}
                              </span>
                              {dateLabel && <span className="kix-order-date"> · {dateLabel}</span>}
                            </div>
                            <div className="kix-order-badges">
                              {statusLabel && (
                                <span className={`kix-order-status ${paid ? 'is-paid' : ''}`.trim()}>
                                  {statusLabel}
                                </span>
                              )}
                              <span className="kix-order-total">{order.total}</span>
                            </div>
                          </div>

                          <div className="kix-order-lines">
                            {order.lines.map((line) => (
                              <div key={line.id} className="kix-order-line">
                                <div>
                                  <strong>
                                    {line.quantity} × {line.productName}
                                  </strong>
                                  {line.details.length > 0 && (
                                    <p className="kix-order-line-meta">{line.details.join(' · ')}</p>
                                  )}
                                  {line.designCode && (
                                    <p className="kix-cart-design-code">
                                      <span className="kix-cart-design-badge">Custom</span>
                                      <span>Design Code: {line.designCode}</span>
                                    </p>
                                  )}
                                </div>
                                <span>{line.totalPrice}</span>
                              </div>
                            ))}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="account-designs-section">
                <div className="account-designs-head">
                  <h3 className="account-section-title">Saved 3D designs</h3>
                  <a href="/shop" className="account-designs-browse">
                    Browse sneakers
                  </a>
                </div>

                {designsLoading ? (
                  <p className="auth-status-copy">Loading your saved designs…</p>
                ) : savedDesigns.length === 0 ? (
                  <div className="account-designs-empty">
                    <Palette size={20} strokeWidth={1.7} aria-hidden="true" />
                    <p>
                      No saved designs yet. Open any sneaker in 3D and click Customize to create your own colorway.
                    </p>
                  </div>
                ) : (
                  <div className="account-designs-grid">
                    {savedDesigns.map((design) => {
                      const gradient = buildCustomSwatchGradient(design.zones);
                      const openHref = `/products/${encodeURIComponent(design.productSlug)}?design=${encodeURIComponent(design.id)}`;
                      return (
                        <article key={design.id} className="account-design-card">
                          <div className="account-design-top">
                            <span
                              className="account-design-swatch"
                              style={{ background: gradient }}
                              aria-hidden="true"
                            />
                            <div className="account-design-meta">
                              <h4 className="account-design-name">{design.designName}</h4>
                              <p className="account-design-product">{design.productName}</p>
                              {design.baseColorName && (
                                <p className="account-design-base">Base: {design.baseColorName}</p>
                              )}
                            </div>
                          </div>

                          <div className="account-design-actions">
                            <a href={openHref} className="kix-btn kix-btn--primary account-design-open">
                              Open in 3D
                            </a>
                            <button
                              type="button"
                              className="account-design-delete"
                              aria-label={`Delete ${design.designName}`}
                              disabled={deletingId === design.id}
                              onClick={() => void handleDeleteDesign(design.id)}
                            >
                              <Trash2 size={16} strokeWidth={1.8} aria-hidden="true" />
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </section>
      </main>

      <SiteFooter
        columns={HOME_FOOTER_COLUMNS}
        onLinkClick={(label, slug) => {
          if (slug === 'design-system') {
            window.location.href = '/design-system';
            return;
          }
          notify(`${label} page coming next`);
        }}
        onSubscribe={(email) => notify(`Subscribed ${email} to Kix drop alerts`)}
        onSocialClick={(network) => notify(`Kix ${network} channel`)}
      />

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
          void checkout();
        }}
      />

      {toast && (
        <div className="ds-toast" role="status" aria-live="polite">
          <span className="ds-toast-dot" aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
