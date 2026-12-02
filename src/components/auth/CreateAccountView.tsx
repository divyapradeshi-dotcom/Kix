import React, { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { logAuthRejected, markPendingGoogleSignIn } from '../../scripts/analytics';
import { useMember } from '../../hooks/members/useMember';
import { googleLoginUrl } from '../../wix/members/auth';
import {
  clearPendingProfileName,
  getSafeReturnTo,
  savePendingProfileName,
} from '../../wix/members/helpers';
import { Button, Checkbox, GoogleGIcon, Input } from '../ui/react';
import { AuthSplitLayout, type AuthAlertState } from './AuthSplitLayout';

interface CreateAccountFormState {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  confirmPassword: string;
  acceptedTerms: boolean;
}

interface CreateAccountErrors {
  firstName?: string;
  lastName?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
  acceptedTerms?: string;
  code?: string;
}

type CreateAccountMode = 'signup' | 'verify' | 'pending';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateCreateAccount(values: CreateAccountFormState): CreateAccountErrors {
  const errors: CreateAccountErrors = {};

  if (!values.firstName.trim()) {
    errors.firstName = 'Enter your first name.';
  }

  if (!values.lastName.trim()) {
    errors.lastName = 'Enter your last name.';
  }

  const trimmedEmail = values.email.trim();
  if (!trimmedEmail) {
    errors.email = 'Enter your email address.';
  } else if (!EMAIL_RE.test(trimmedEmail)) {
    errors.email = 'Enter a valid email address.';
  }

  if (!values.password) {
    errors.password = 'Create a password.';
  } else if (values.password.length < 8) {
    errors.password = 'Use at least 8 characters.';
  } else if (!/[A-Za-z]/.test(values.password) || !/[0-9]/.test(values.password)) {
    errors.password = 'Include at least 1 letter and 1 number.';
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = 'Confirm your password.';
  } else if (values.confirmPassword !== values.password) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  if (!values.acceptedTerms) {
    errors.acceptedTerms = 'Agree to the Terms of Service and Privacy Policy to continue.';
  }

  return errors;
}

function formatSignupError(errorCode?: string, message?: string): string {
  if (
    errorCode === 'captchaRequired' ||
    errorCode === 'missingCaptchaToken' ||
    errorCode === 'invalidCaptchaToken'
  ) {
    return 'This site currently requires CAPTCHA verification for sign-up. Disable reCAPTCHA under Wix Dashboard → Settings → Member signup to enable direct registration.';
  }
  return message ?? 'Could not create your account right now.';
}

/** Kix Create Account view backed by Wix Members (`/api/auth/signup`, email verification, Google, and profile sync). */
export function CreateAccountView() {
  const { member, loggedIn, loading: sessionLoading, register, verifyEmail, logout } = useMember();

  const [mode, setMode] = useState<CreateAccountMode>('signup');
  const [form, setForm] = useState<CreateAccountFormState>({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
    acceptedTerms: false,
  });
  const [verificationCode, setVerificationCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submittedOnce, setSubmittedOnce] = useState(false);
  const [errors, setErrors] = useState<CreateAccountErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [alert, setAlert] = useState<AuthAlertState | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const toastTimer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, []);

  function notify(message: string) {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }

  function updateField<K extends keyof CreateAccountFormState>(
    key: K,
    value: CreateAccountFormState[K],
  ) {
    const next = { ...form, [key]: value };
    setForm(next);
    if (submittedOnce) {
      setErrors(validateCreateAccount(next));
    }
    if (alert) {
      setAlert(null);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting || googleLoading) return;

    setSubmittedOnce(true);
    const nextErrors = validateCreateAccount(form);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      logAuthRejected({
        auth_flow: 'create-account',
        error_category: nextErrors.email
          ? 'invalid-email'
          : nextErrors.password || nextErrors.confirmPassword
            ? 'weak-password'
            : 'unknown',
      });
      setAlert(null);
      return;
    }

    const returnTo = getSafeReturnTo('/account');
    setAlert(null);
    setSubmitting(true);
    savePendingProfileName(form.firstName, form.lastName);

    try {
      const result = await register(form.email.trim(), form.password, undefined, { returnTo });
      if (result.state === 'SUCCESS') {
        if (!result.redirectUrl) window.location.assign(returnTo);
        return;
      }
      if (result.state === 'EMAIL_VERIFICATION_REQUIRED') {
        setVerificationCode('');
        setErrors({});
        setMode('verify');
        setAlert({
          tone: 'info',
          message: `Enter the verification code sent to ${form.email.trim()} to activate your account.`,
        });
        return;
      }
      if (result.state === 'OWNER_APPROVAL_REQUIRED') {
        clearPendingProfileName();
        setMode('pending');
        setAlert(null);
        return;
      }

      clearPendingProfileName();
      setAlert({
        tone: 'error',
        message: formatSignupError(result.errorCode, result.error),
      });
    } catch (err) {
      clearPendingProfileName();
      setAlert({
        tone: 'error',
        message: err instanceof Error ? err.message : 'Could not create your account right now.',
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVerifySubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;

    const code = verificationCode.trim();
    if (!code) {
      logAuthRejected({ auth_flow: 'email_verification', error_category: 'bad-code' });
      setErrors({ code: 'Enter the verification code from your email.' });
      return;
    }

    const returnTo = getSafeReturnTo('/account');
    setErrors({});
    setAlert(null);
    setSubmitting(true);

    try {
      const result = await verifyEmail(code, { authFlow: 'create-account' });
      if (result.state === 'SUCCESS') {
        if (!result.redirectUrl) window.location.assign(returnTo);
        return;
      }
      if (result.state === 'OWNER_APPROVAL_REQUIRED') {
        clearPendingProfileName();
        setMode('pending');
        return;
      }
      setAlert({
        tone: 'error',
        message: result.error ?? 'Invalid or expired verification code.',
      });
    } catch (err) {
      setAlert({
        tone: 'error',
        message: err instanceof Error ? err.message : 'Could not verify code right now.',
      });
    } finally {
      setSubmitting(false);
    }
  }

  function handleGoogleContinue() {
    if (submitting || googleLoading) return;
    setAlert(null);
    setGoogleLoading(true);
    const returnTo = getSafeReturnTo('/account');
    markPendingGoogleSignIn('create-account');
    window.location.assign(googleLoginUrl(returnTo));
  }

  const busy = submitting || googleLoading;
  const cardTitle =
    mode === 'verify'
      ? 'VERIFY EMAIL'
      : mode === 'pending'
        ? 'APPROVAL PENDING'
        : 'CREATE ACCOUNT';

  return (
    <AuthSplitLayout
      heroTitle={
        <>
          JOIN A BIGGER
          <br />
          SNEAKER CULTURE
        </>
      }
      heroSubtitle="Create an account to track orders, save your favorites, and get early access to new releases."
      heroImageUrl="/images/unsplash/studio-box-sneaker.jpg"
      heroImageAlt="Pair of Kix studio sneakers arranged on a clean white plinth"
      heroTone="warm"
      cardTitle={cardTitle}
      alert={alert}
      onDismissAlert={() => setAlert(null)}
      toast={toast}
    >
      {!sessionLoading && loggedIn ? (
        <div className="auth-form">
          <p className="auth-status-copy">
            You are already signed in{member?.displayName ? ` as ${member.displayName}` : ''}.
          </p>
          <a href="/account" className="kix-btn kix-btn--primary kix-btn--center kix-btn--auth-cta">
            GO TO MY ACCOUNT
          </a>
          <Button
            type="button"
            variant="outline"
            showChevron={false}
            className="kix-btn--center"
            onClick={() => void logout('/create-account', { location: 'auth' })}
          >
            Sign out
          </Button>
        </div>
      ) : mode === 'pending' ? (
        <div className="auth-form">
          <p className="auth-status-copy">
            Your account request was submitted and is awaiting owner approval before you can sign in.
          </p>
          <a href="/sign-in" className="kix-btn kix-btn--outline kix-btn--center">
            Go to sign in
          </a>
        </div>
      ) : mode === 'verify' ? (
        <form className="auth-form" onSubmit={handleVerifySubmit} noValidate>
          <p className="auth-status-copy">
            We sent a verification code to <strong>{form.email.trim()}</strong>.
          </p>
          <div className="kix-field">
            <label className="kix-field-label" htmlFor="signup-verify-code">
              Verification code
            </label>
            <Input
              id="signup-verify-code"
              name="verificationCode"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="Enter verification code"
              value={verificationCode}
              invalid={Boolean(errors.code)}
              aria-invalid={Boolean(errors.code) || undefined}
              aria-describedby={errors.code ? 'signup-verify-error' : undefined}
              disabled={busy}
              onChange={(e) => {
                setVerificationCode(e.target.value);
                if (errors.code) setErrors({});
              }}
            />
            {errors.code && (
              <p id="signup-verify-error" className="kix-field-error" role="alert">
                {errors.code}
              </p>
            )}
          </div>
          <Button
            type="submit"
            variant="primary"
            showChevron={false}
            loading={submitting}
            loadingLabel="VERIFYING..."
            className="kix-btn--center kix-btn--auth-cta"
          >
            VERIFY & CREATE ACCOUNT
          </Button>
          <p className="auth-switch-row">
            <button
              type="button"
              className="kix-inline-link kix-inline-link--strong"
              disabled={busy}
              onClick={() => {
                clearPendingProfileName();
                setMode('signup');
                setErrors({});
                setAlert(null);
              }}
            >
              Back to create account
            </button>
          </p>
        </form>
      ) : (
        <>
          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="auth-name-row">
              <div className="kix-field">
                <label className="kix-sr-only" htmlFor="signup-first-name">
                  First name
                </label>
                <Input
                  id="signup-first-name"
                  name="firstName"
                  type="text"
                  autoComplete="given-name"
                  placeholder="First name"
                  value={form.firstName}
                  invalid={Boolean(errors.firstName)}
                  aria-invalid={Boolean(errors.firstName) || undefined}
                  aria-describedby={errors.firstName ? 'signup-first-error' : undefined}
                  disabled={busy}
                  onChange={(e) => updateField('firstName', e.target.value)}
                />
                {errors.firstName && (
                  <p id="signup-first-error" className="kix-field-error" role="alert">
                    {errors.firstName}
                  </p>
                )}
              </div>

              <div className="kix-field">
                <label className="kix-sr-only" htmlFor="signup-last-name">
                  Last name
                </label>
                <Input
                  id="signup-last-name"
                  name="lastName"
                  type="text"
                  autoComplete="family-name"
                  placeholder="Last name"
                  value={form.lastName}
                  invalid={Boolean(errors.lastName)}
                  aria-invalid={Boolean(errors.lastName) || undefined}
                  aria-describedby={errors.lastName ? 'signup-last-error' : undefined}
                  disabled={busy}
                  onChange={(e) => updateField('lastName', e.target.value)}
                />
                {errors.lastName && (
                  <p id="signup-last-error" className="kix-field-error" role="alert">
                    {errors.lastName}
                  </p>
                )}
              </div>
            </div>

            <div className="kix-field">
              <label className="kix-sr-only" htmlFor="signup-email">
                Email address
              </label>
              <Input
                id="signup-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="Email address"
                value={form.email}
                invalid={Boolean(errors.email)}
                aria-invalid={Boolean(errors.email) || undefined}
                aria-describedby={errors.email ? 'signup-email-error' : undefined}
                disabled={busy}
                onChange={(e) => updateField('email', e.target.value)}
              />
              {errors.email && (
                <p id="signup-email-error" className="kix-field-error" role="alert">
                  {errors.email}
                </p>
              )}
            </div>

            <div className="kix-field">
              <label className="kix-sr-only" htmlFor="signup-password">
                Password
              </label>
              <Input
                id="signup-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Password"
                value={form.password}
                invalid={Boolean(errors.password)}
                aria-invalid={Boolean(errors.password) || undefined}
                aria-describedby={errors.password ? 'signup-password-error' : undefined}
                disabled={busy}
                onChange={(e) => updateField('password', e.target.value)}
                trailingAction={
                  <button
                    type="button"
                    className="kix-input-action"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                    disabled={busy}
                    onClick={() => setShowPassword((prev) => !prev)}
                  >
                    {showPassword ? <EyeOff size={16} strokeWidth={1.8} /> : <Eye size={16} strokeWidth={1.8} />}
                  </button>
                }
              />
              {errors.password && (
                <p id="signup-password-error" className="kix-field-error" role="alert">
                  {errors.password}
                </p>
              )}
            </div>

            <div className="kix-field">
              <label className="kix-sr-only" htmlFor="signup-confirm-password">
                Confirm password
              </label>
              <Input
                id="signup-confirm-password"
                name="confirmPassword"
                type={showConfirmPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Confirm password"
                value={form.confirmPassword}
                invalid={Boolean(errors.confirmPassword)}
                aria-invalid={Boolean(errors.confirmPassword) || undefined}
                aria-describedby={errors.confirmPassword ? 'signup-confirm-error' : undefined}
                disabled={busy}
                onChange={(e) => updateField('confirmPassword', e.target.value)}
                trailingAction={
                  <button
                    type="button"
                    className="kix-input-action"
                    aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                    aria-pressed={showConfirmPassword}
                    disabled={busy}
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={16} strokeWidth={1.8} />
                    ) : (
                      <Eye size={16} strokeWidth={1.8} />
                    )}
                  </button>
                }
              />
              {errors.confirmPassword && (
                <p id="signup-confirm-error" className="kix-field-error" role="alert">
                  {errors.confirmPassword}
                </p>
              )}
            </div>

            <div className="kix-field">
              <Checkbox
                id="signup-terms"
                checked={form.acceptedTerms}
                invalid={Boolean(errors.acceptedTerms)}
                disabled={busy}
                ariaLabel="Agree to Terms of Service and Privacy Policy"
                label="I agree to the "
                trailingContent={
                  <>
                    <button
                      type="button"
                      className="kix-inline-link"
                      disabled={busy}
                      onClick={() => notify('Terms of Service page coming next')}
                    >
                      Terms of Service
                    </button>{' '}
                    and{' '}
                    <button
                      type="button"
                      className="kix-inline-link"
                      disabled={busy}
                      onClick={() => notify('Privacy Policy page coming next')}
                    >
                      Privacy Policy
                    </button>
                    .
                  </>
                }
                onChange={(checked) => updateField('acceptedTerms', checked)}
              />
              {errors.acceptedTerms && (
                <p className="kix-field-error" role="alert">
                  {errors.acceptedTerms}
                </p>
              )}
            </div>

            <Button
              type="submit"
              variant="primary"
              showChevron={false}
              loading={submitting}
              loadingLabel="CREATING ACCOUNT..."
              disabled={googleLoading}
              className="kix-btn--center kix-btn--auth-cta"
            >
              CREATE ACCOUNT
            </Button>
          </form>

          <div className="kix-auth-divider" aria-hidden="true">
            <span>OR</span>
          </div>

          <Button
            type="button"
            variant="outline"
            showChevron={false}
            loading={googleLoading}
            loadingLabel="Connecting to Google..."
            disabled={submitting}
            leadingIcon={<GoogleGIcon size={18} />}
            className="kix-btn--center"
            onClick={handleGoogleContinue}
          >
            Continue with Google
          </Button>

          <p className="auth-switch-row">
            Already have an account?{' '}
            <a href="/sign-in" className="kix-inline-link kix-inline-link--strong">
              Sign in
            </a>
          </p>
        </>
      )}
    </AuthSplitLayout>
  );
}
