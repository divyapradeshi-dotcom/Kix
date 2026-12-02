import React, { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import {
  classifyAuthErrorCategory,
  logAuthCompleted,
  logAuthRejected,
  markPendingGoogleSignIn,
  track,
} from '../../scripts/analytics';
import { useMember } from '../../hooks/members/useMember';
import { googleLoginUrl, sendPasswordRecovery } from '../../wix/members/auth';
import { getSafeReturnTo } from '../../wix/members/helpers';
import { Button, Checkbox, GoogleGIcon, Input } from '../ui/react';
import { AuthSplitLayout, type AuthAlertState } from './AuthSplitLayout';

interface SignInErrors {
  email?: string;
  password?: string;
  code?: string;
  forgotEmail?: string;
}

type SignInMode = 'signin' | 'verify' | 'forgot' | 'pending';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateSignIn(email: string, password: string): SignInErrors {
  const errors: SignInErrors = {};
  const trimmedEmail = email.trim();

  if (!trimmedEmail) {
    errors.email = 'Enter your email address.';
  } else if (!EMAIL_RE.test(trimmedEmail)) {
    errors.email = 'Enter a valid email address.';
  }

  if (!password) {
    errors.password = 'Enter your password.';
  } else if (password.length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  }

  return errors;
}

function validateEmailOnly(email: string, key: 'forgotEmail'): SignInErrors {
  const trimmed = email.trim();
  if (!trimmed) return { [key]: 'Enter your email address.' };
  if (!EMAIL_RE.test(trimmed)) return { [key]: 'Enter a valid email address.' };
  return {};
}

/** Kix Sign In view backed by Wix Members (`/api/auth/login`, email verification, Google, and recovery). */
export function SignInView() {
  const { member, loggedIn, loading: sessionLoading, login, verifyEmail, logout } = useMember();

  const [mode, setMode] = useState<SignInMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [forgotEmail, setForgotEmail] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [submittedOnce, setSubmittedOnce] = useState(false);
  const [errors, setErrors] = useState<SignInErrors>({});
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

  function handleFieldChange(nextEmail: string, nextPassword: string) {
    if (submittedOnce) {
      setErrors(validateSignIn(nextEmail, nextPassword));
    }
    if (alert) setAlert(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting || googleLoading) return;

    setSubmittedOnce(true);
    const nextErrors = validateSignIn(email, password);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      logAuthRejected({
        auth_flow: 'sign-in',
        error_category: nextErrors.email ? 'invalid-email' : 'wrong-credentials',
      });
      setAlert(null);
      return;
    }

    const returnTo = getSafeReturnTo('/account');
    setAlert(null);
    setSubmitting(true);

    try {
      const result = await login(email.trim(), password, { returnTo });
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
          message: `Enter the verification code sent to ${email.trim()} to finish signing in.`,
        });
        return;
      }
      if (result.state === 'OWNER_APPROVAL_REQUIRED') {
        setMode('pending');
        setAlert(null);
        return;
      }
      setAlert({
        tone: 'error',
        message: result.error ?? 'Could not sign in. Check your email and password.',
      });
    } catch (err) {
      setAlert({
        tone: 'error',
        message: err instanceof Error ? err.message : 'Could not sign in right now.',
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
      const result = await verifyEmail(code, { authFlow: 'sign-in' });
      if (result.state === 'SUCCESS') {
        if (!result.redirectUrl) window.location.assign(returnTo);
        return;
      }
      if (result.state === 'OWNER_APPROVAL_REQUIRED') {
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

  async function handleForgotSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;

    const nextErrors = validateEmailOnly(forgotEmail, 'forgotEmail');
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      logAuthRejected({ auth_flow: 'forgot', error_category: 'invalid-email' });
      setAlert(null);
      return;
    }

    setAlert(null);
    setSubmitting(true);

    try {
      const res = await sendPasswordRecovery(forgotEmail.trim());
      if (res.ok) {
        track('password_reset_requested', { outcome: 'sent' });
        logAuthCompleted({ auth_flow: 'forgot', outcome: 'sent' });
        setAlert({
          tone: 'success',
          message: `If an account exists for ${forgotEmail.trim()}, a password reset link is on its way.`,
        });
        notify('Recovery email sent');
        return;
      }
      logAuthRejected({
        auth_flow: 'forgot',
        error_category: classifyAuthErrorCategory(res.errorCode, res.error),
      });
      setAlert({
        tone: 'error',
        message: res.error ?? 'Could not send password recovery email.',
      });
    } catch (err) {
      logAuthRejected({ auth_flow: 'forgot', error_category: 'service-error' });
      setAlert({
        tone: 'error',
        message: err instanceof Error ? err.message : 'Could not send recovery email.',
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
    markPendingGoogleSignIn('sign-in');
    window.location.assign(googleLoginUrl(returnTo));
  }

  const busy = submitting || googleLoading;

  const cardTitle =
    mode === 'forgot'
      ? 'RESET PASSWORD'
      : mode === 'verify'
        ? 'VERIFY EMAIL'
        : mode === 'pending'
          ? 'APPROVAL PENDING'
          : 'SIGN IN';

  return (
    <AuthSplitLayout
      heroTitle={
        <>
          SNEAKERS
          <br />
          MOVE CULTURE
          <br />
          FORWARD
        </>
      }
      heroSubtitle={
        <>
          Same passion.
          <br />
          A more personal experience.
        </>
      }
      heroImageUrl="/images/unsplash/cream-gum-sneaker.jpg"
      heroImageAlt="Kix low-top sneakers displayed on a minimalist studio pedestal"
      heroTone="cool"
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
            onClick={() => void logout('/sign-in', { location: 'auth' })}
          >
            Sign out
          </Button>
        </div>
      ) : mode === 'pending' ? (
        <div className="auth-form">
          <p className="auth-status-copy">
            Your account is awaiting owner approval. Once approved, return here to sign in.
          </p>
          <Button
            type="button"
            variant="outline"
            showChevron={false}
            className="kix-btn--center"
            onClick={() => {
              setMode('signin');
              setAlert(null);
            }}
          >
            Back to sign in
          </Button>
        </div>
      ) : mode === 'verify' ? (
        <form className="auth-form" onSubmit={handleVerifySubmit} noValidate>
          <p className="auth-status-copy">
            We sent a verification code to <strong>{email.trim()}</strong>.
          </p>
          <div className="kix-field">
            <label className="kix-field-label" htmlFor="signin-verify-code">
              Verification code
            </label>
            <Input
              id="signin-verify-code"
              name="verificationCode"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="Enter verification code"
              value={verificationCode}
              invalid={Boolean(errors.code)}
              aria-invalid={Boolean(errors.code) || undefined}
              aria-describedby={errors.code ? 'signin-verify-error' : undefined}
              disabled={busy}
              onChange={(e) => {
                setVerificationCode(e.target.value);
                if (errors.code) setErrors({});
              }}
            />
            {errors.code && (
              <p id="signin-verify-error" className="kix-field-error" role="alert">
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
            VERIFY & SIGN IN
          </Button>
          <p className="auth-switch-row">
            <button
              type="button"
              className="kix-inline-link kix-inline-link--strong"
              disabled={busy}
              onClick={() => {
                setMode('signin');
                setErrors({});
                setAlert(null);
              }}
            >
              Back to sign in
            </button>
          </p>
        </form>
      ) : mode === 'forgot' ? (
        <form className="auth-form" onSubmit={handleForgotSubmit} noValidate>
          <p className="auth-status-copy">
            Enter your account email and we will send you a link to reset your password.
          </p>
          <div className="kix-field">
            <label className="kix-field-label" htmlFor="forgot-email">
              Email
            </label>
            <Input
              id="forgot-email"
              name="forgotEmail"
              type="email"
              autoComplete="email"
              placeholder="Enter your email"
              value={forgotEmail}
              invalid={Boolean(errors.forgotEmail)}
              aria-invalid={Boolean(errors.forgotEmail) || undefined}
              aria-describedby={errors.forgotEmail ? 'forgot-email-error' : undefined}
              disabled={busy}
              onChange={(e) => {
                setForgotEmail(e.target.value);
                if (errors.forgotEmail) setErrors({});
                if (alert) setAlert(null);
              }}
            />
            {errors.forgotEmail && (
              <p id="forgot-email-error" className="kix-field-error" role="alert">
                {errors.forgotEmail}
              </p>
            )}
          </div>
          <Button
            type="submit"
            variant="primary"
            showChevron={false}
            loading={submitting}
            loadingLabel="SENDING LINK..."
            className="kix-btn--center kix-btn--auth-cta"
          >
            SEND RECOVERY EMAIL
          </Button>
          <p className="auth-switch-row">
            Remembered your password?{' '}
            <button
              type="button"
              className="kix-inline-link kix-inline-link--strong"
              disabled={busy}
              onClick={() => {
                setMode('signin');
                setErrors({});
                setAlert(null);
              }}
            >
              Back to sign in
            </button>
          </p>
        </form>
      ) : (
        <>
          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="kix-field">
              <label className="kix-field-label" htmlFor="signin-email">
                Email
              </label>
              <Input
                id="signin-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="Enter your email"
                value={email}
                invalid={Boolean(errors.email)}
                aria-invalid={Boolean(errors.email) || undefined}
                aria-describedby={errors.email ? 'signin-email-error' : undefined}
                disabled={busy}
                onChange={(e) => {
                  const val = e.target.value;
                  setEmail(val);
                  handleFieldChange(val, password);
                }}
              />
              {errors.email && (
                <p id="signin-email-error" className="kix-field-error" role="alert">
                  {errors.email}
                </p>
              )}
            </div>

            <div className="kix-field">
              <label className="kix-field-label" htmlFor="signin-password">
                Password
              </label>
              <Input
                id="signin-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                invalid={Boolean(errors.password)}
                aria-invalid={Boolean(errors.password) || undefined}
                aria-describedby={errors.password ? 'signin-password-error' : undefined}
                disabled={busy}
                onChange={(e) => {
                  const val = e.target.value;
                  setPassword(val);
                  handleFieldChange(email, val);
                }}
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
                <p id="signin-password-error" className="kix-field-error" role="alert">
                  {errors.password}
                </p>
              )}
            </div>

            <div className="auth-meta-row">
              <Checkbox
                id="signin-remember"
                checked={rememberMe}
                disabled={busy}
                label="Remember me"
                onChange={setRememberMe}
              />

              <button
                type="button"
                className="kix-inline-link"
                disabled={busy}
                onClick={() => {
                  setForgotEmail(email.trim());
                  setErrors({});
                  setAlert(null);
                  setMode('forgot');
                }}
              >
                Forgot password?
              </button>
            </div>

            <Button
              type="submit"
              variant="primary"
              showChevron={false}
              loading={submitting}
              loadingLabel="SIGNING IN..."
              disabled={googleLoading}
              className="kix-btn--center kix-btn--auth-cta"
            >
              SIGN IN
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
            New to Kix?{' '}
            <a href="/create-account" className="kix-inline-link kix-inline-link--strong">
              Create an account
            </a>
          </p>
        </>
      )}
    </AuthSplitLayout>
  );
}
