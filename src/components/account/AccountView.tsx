import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, LogOut, Package, Palette, Pencil, Trash2, X } from 'lucide-react';
import { HOME_FOOTER_COLUMNS, INITIAL_HOME_CART, NAV_ITEMS } from '../../data/mock';
import type { NavHrefs } from '../../data/nav';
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
  nickname?: string;
  phone?: string;
  photoUrl?: string;
}

export interface AccountViewProps {
  navHrefs?: NavHrefs;
}

const DEFAULT_NAV_HREFS: NavHrefs = {
  MEN: '/shop',
  WOMEN: '/shop',
  KIDS: '/shop',
  NEW_ARRIVALS: '/shop',
  POPULAR: '/shop',
};

function isValidHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

/** Kix member account page with auth gate, profile view/edit, order history, saved designs, and sign out. */
export function AccountView({ navHrefs = DEFAULT_NAV_HREFS }: AccountViewProps) {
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

  const [editing, setEditing] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [nickname, setNickname] = useState('');
  const [phone, setPhone] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [avatarFailed, setAvatarFailed] = useState(false);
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
    setNickname(member.nickname);
    setPhone(member.phone);
    setPhotoUrl(member.photoUrl);
    setAvatarFailed(false);
  }, [member?.firstName, member?.lastName, member?.nickname, member?.phone, member?.photoUrl, member?.id]);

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

  function startEditing() {
    if (!member) return;
    setFirstName(member.firstName);
    setLastName(member.lastName);
    setNickname(member.nickname);
    setPhone(member.phone);
    setPhotoUrl(member.photoUrl);
    setAvatarFailed(false);
    setErrors({});
    setAlert(null);
    setEditing(true);
  }

  function handleCancelEdit() {
    if (member) {
      setFirstName(member.firstName);
      setLastName(member.lastName);
      setNickname(member.nickname);
      setPhone(member.phone);
      setPhotoUrl(member.photoUrl);
    }
    setAvatarFailed(false);
    setErrors({});
    setAlert(null);
    setEditing(false);
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;

    const trimmedFirst = firstName.trim();
    const trimmedLast = lastName.trim();
    const trimmedNickname = nickname.trim();
    const trimmedPhone = phone.trim();
    const trimmedPhoto = photoUrl.trim();
    const nextErrors: ProfileErrors = {};

    if (!trimmedFirst) {
      nextErrors.firstName = 'Enter your first name.';
    } else if (trimmedFirst.length > 80) {
      nextErrors.firstName = 'First name must be 80 characters or fewer.';
    }

    if (!trimmedLast) {
      nextErrors.lastName = 'Enter your last name.';
    } else if (trimmedLast.length > 80) {
      nextErrors.lastName = 'Last name must be 80 characters or fewer.';
    }

    if (trimmedNickname.length > 80) {
      nextErrors.nickname = 'Display name must be 80 characters or fewer.';
    }

    if (trimmedPhone && !/^[+\d\s().-]{7,24}$/.test(trimmedPhone)) {
      nextErrors.phone = 'Enter a valid phone number.';
    }

    if (trimmedPhoto && !isValidHttpsUrl(trimmedPhoto)) {
      nextErrors.photoUrl = 'Enter a valid https:// image URL.';
    }

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      setAlert(null);
      return;
    }

    setSaving(true);
    setAlert(null);

    try {
      const res = await updateProfile({
        firstName: trimmedFirst,
        lastName: trimmedLast,
        nickname: trimmedNickname,
        phone: trimmedPhone,
        photoUrl: trimmedPhoto,
      });
      if (res.ok) {
        track('profile_name_updated', { source: 'account_form' });
        setEditing(false);
        setAlert({ tone: 'success', message: 'Your profile has been updated.' });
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
  const fullName = [member?.firstName, member?.lastName].filter(Boolean).join(' ').trim();
  const previewPhoto = editing ? photoUrl.trim() : member?.photoUrl ?? '';
  const showAvatarImage = Boolean(previewPhoto) && isValidHttpsUrl(previewPhoto) && !avatarFailed;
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
          const hrefMap: Record<string, string> = {
            MEN: navHrefs.MEN,
            WOMEN: navHrefs.WOMEN,
            KIDS: navHrefs.KIDS,
            'NEW ARRIVALS': navHrefs.NEW_ARRIVALS,
            POPULAR: navHrefs.POPULAR,
          };
          window.location.href = hrefMap[item] ?? '/shop';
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
                  {showAvatarImage ? (
                    <img
                      src={previewPhoto}
                      alt={member?.displayName ? `${member.displayName} avatar` : 'Member avatar'}
                      className="account-avatar"
                      onError={() => setAvatarFailed(true)}
                    />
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
              ) : !editing ? (
                <div className="account-profile-section">
                  <div className="account-designs-head">
                    <h3 className="account-section-title">Profile details</h3>
                    <Button
                      type="button"
                      variant="outline"
                      showChevron={false}
                      leadingIcon={<Pencil size={14} strokeWidth={1.8} />}
                      onClick={startEditing}
                    >
                      Edit profile
                    </Button>
                  </div>

                  <dl className="account-info-grid">
                    <div className="account-info-item">
                      <dt className="account-info-label">Full name</dt>
                      <dd className="account-info-value">{fullName || member.displayName || 'Not set'}</dd>
                    </div>
                    <div className="account-info-item">
                      <dt className="account-info-label">Display name</dt>
                      <dd className="account-info-value">{member.nickname || member.displayName || 'Not set'}</dd>
                    </div>
                    <div className="account-info-item">
                      <dt className="account-info-label">Email address</dt>
                      <dd className="account-info-value">{member.loginEmail || 'Not set'}</dd>
                    </div>
                    <div className="account-info-item">
                      <dt className="account-info-label">Phone number</dt>
                      <dd className="account-info-value">{member.phone || 'Not set'}</dd>
                    </div>
                    <div className="account-info-item">
                      <dt className="account-info-label">Member since</dt>
                      <dd className="account-info-value">{member.memberSince || '—'}</dd>
                    </div>
                    <div className="account-info-item">
                      <dt className="account-info-label">Membership</dt>
                      <dd className="account-info-value">Active Kix Member</dd>
                    </div>
                  </dl>
                </div>
              ) : (
                <form className="account-form" onSubmit={handleSaveProfile} noValidate>
                  <div className="account-designs-head">
                    <h3 className="account-section-title">Edit profile</h3>
                  </div>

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

                    <div className="kix-field">
                      <label className="kix-field-label" htmlFor="account-nickname">
                        Display name
                      </label>
                      <Input
                        id="account-nickname"
                        name="nickname"
                        type="text"
                        autoComplete="nickname"
                        placeholder="Display name (optional)"
                        value={nickname}
                        invalid={Boolean(errors.nickname)}
                        aria-invalid={Boolean(errors.nickname) || undefined}
                        aria-describedby={errors.nickname ? 'account-nickname-error' : undefined}
                        disabled={saving}
                        onChange={(e) => {
                          setNickname(e.target.value);
                          if (errors.nickname) setErrors((prev) => ({ ...prev, nickname: undefined }));
                        }}
                      />
                      {errors.nickname && (
                        <p id="account-nickname-error" className="kix-field-error" role="alert">
                          {errors.nickname}
                        </p>
                      )}
                    </div>

                    <div className="kix-field">
                      <label className="kix-field-label" htmlFor="account-phone">
                        Phone number
                      </label>
                      <Input
                        id="account-phone"
                        name="phone"
                        type="tel"
                        autoComplete="tel"
                        placeholder="Phone number (optional)"
                        value={phone}
                        invalid={Boolean(errors.phone)}
                        aria-invalid={Boolean(errors.phone) || undefined}
                        aria-describedby={errors.phone ? 'account-phone-error' : undefined}
                        disabled={saving}
                        onChange={(e) => {
                          setPhone(e.target.value);
                          if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
                        }}
                      />
                      {errors.phone && (
                        <p id="account-phone-error" className="kix-field-error" role="alert">
                          {errors.phone}
                        </p>
                      )}
                    </div>

                    <div className="kix-field">
                      <label className="kix-field-label" htmlFor="account-email">
                        Email address
                      </label>
                      <Input
                        id="account-email"
                        name="email"
                        type="email"
                        value={member.loginEmail}
                        disabled
                        readOnly
                      />
                    </div>

                    <div className="kix-field">
                      <label className="kix-field-label" htmlFor="account-photo-url">
                        Profile image URL
                      </label>
                      <Input
                        id="account-photo-url"
                        name="photoUrl"
                        type="url"
                        placeholder="https://example.com/avatar.jpg"
                        value={photoUrl}
                        invalid={Boolean(errors.photoUrl)}
                        aria-invalid={Boolean(errors.photoUrl) || undefined}
                        aria-describedby={errors.photoUrl ? 'account-photo-error' : undefined}
                        disabled={saving}
                        onChange={(e) => {
                          setPhotoUrl(e.target.value);
                          setAvatarFailed(false);
                          if (errors.photoUrl) setErrors((prev) => ({ ...prev, photoUrl: undefined }));
                        }}
                      />
                      {errors.photoUrl && (
                        <p id="account-photo-error" className="kix-field-error" role="alert">
                          {errors.photoUrl}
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
                    <Button
                      type="button"
                      variant="outline"
                      showChevron={false}
                      disabled={saving}
                      onClick={handleCancelEdit}
                    >
                      Cancel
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
