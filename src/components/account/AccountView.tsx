import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, LogOut, X } from 'lucide-react';
import { HOME_FOOTER_COLUMNS, INITIAL_HOME_CART, NAV_ITEMS } from '../../data/mock';
import { track } from '../../scripts/analytics';
import { useMember } from '../../hooks/members/useMember';
import { consumePendingProfileName } from '../../wix/members/helpers';
import type { Cart } from '../../wix/storefront/types';
import { Button, CartPreviewDrawer, Input, SiteFooter, SiteHeader } from '../ui/react';
import type { AuthAlertState } from '../auth/AuthSplitLayout';

interface ProfileErrors {
  firstName?: string;
  lastName?: string;
}

/** Simple Kix member account page with auth gate, profile details, editable name, and sign out. */
export function AccountView() {
  const { member, loggedIn, loading, error: storeError, updateProfile, logout } = useMember();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [errors, setErrors] = useState<ProfileErrors>({});
  const [saving, setSaving] = useState(false);
  const [alert, setAlert] = useState<AuthAlertState | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [cart] = useState<Cart>(INITIAL_HOME_CART);
  const [toast, setToast] = useState<string | null>(null);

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
        onClose={() => setCartOpen(false)}
        onUpdateQty={() => {}}
        onRemoveLine={() => {}}
        onCheckout={() => notify('Add sneakers from the home page to check out')}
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
