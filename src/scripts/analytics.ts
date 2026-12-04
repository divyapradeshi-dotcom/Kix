import posthog from "posthog-js";
import type { CaptureLogOptions, CaptureResult, Properties } from "posthog-js";

/** Pinned PostHog configuration defaults snapshot supported by installed posthog-js. */
export const POSTHOG_DEFAULTS_DATE = "2026-08-30" as const;

export type AuthFlow = "sign-in" | "create-account" | "forgot" | "email_verification";
export type AuthSuccessOutcome = "redirect" | "verify-email" | "pending-approval" | "sent";
export type AuthErrorCategory =
  | "wrong-credentials"
  | "email-taken"
  | "invalid-email"
  | "weak-password"
  | "reset-required"
  | "captcha"
  | "bad-code"
  | "code-expired"
  | "already-logged-in"
  | "service-error"
  | "unknown";

/** Typed analytics event catalog for Kix. */
export interface AnalyticsEventMap {
  member_sign_in_completed: {
    method: "email" | "google";
    outcome: "redirect" | "session";
  };
  member_registration_submitted: {
    outcome: "redirect" | "verify-email" | "pending-approval";
  };
  email_verification_completed: {
    auth_flow: "sign-in" | "create-account" | "email_verification";
    outcome: "redirect" | "session" | "pending-approval";
  };
  password_reset_requested: {
    outcome: "sent";
  };
  profile_name_updated: {
    source: "account_form";
  };
  member_sign_out_requested: {
    location: "header" | "account" | "auth";
  };
  product_viewed: {
    product_id: string;
    product_slug: string;
    price_label?: string;
    is_on_sale?: boolean;
  };
  "3d_view_opened": {
    product_id: string;
    product_slug: string;
    source: "pill" | "thumbnail";
  };
  customizer_opened: {
    product_id: string;
    product_slug: string;
  };
  custom_design_saved: {
    product_id: string;
    product_slug: string;
  };
  custom_design_opened: {
    product_id: string;
    product_slug: string;
    source: "account" | "product_panel";
  };
  product_clicked: {
    product_id: string;
    product_slug: string;
    section: "new_arrivals" | "popular" | "hero" | "shop" | "related";
    position: number;
    price_label?: string;
    is_on_sale?: boolean;
  };
  promotion_clicked: {
    promotion_id: string;
    promotion_type: "hero" | "limited_collection";
    slide_index: number;
    target_slug: string;
    target_type: "product" | "category";
  };
  category_clicked: {
    category_id: string;
    category_slug: string;
    position: number;
    source: "home_grid" | "header_nav" | "promo" | "shop_rail";
  };
  add_to_cart_clicked: {
    product_id: string;
    product_slug: string;
    section: "new_arrivals" | "popular" | "shop" | "product" | "related";
    source:
      | "home_quick_add_open"
      | "home_quick_add_submit"
      | "shop_quick_add_open"
      | "shop_quick_add_submit"
      | "product_page_submit"
      | "related_quick_add_open"
      | "related_quick_add_submit";
    variant_id?: string;
  };
  checkout_started: {
    item_count: number;
    has_coupon: boolean;
  };
  thank_you_viewed: {
    source: "hosted_checkout";
  };
}

export type AnalyticsEventName = keyof AnalyticsEventMap;

export interface TrackOptions {
  /** Use sendBeacon + immediate send before full-page navigation or form submit. */
  immediate?: boolean;
}

const DEFAULT_POSTHOG_HOST = "https://us.i.posthog.com";
const PENDING_GOOGLE_SIGN_IN_KEY = "kix.pendingGoogleSignIn";
const PENDING_GOOGLE_MAX_AGE_MS = 15 * 60 * 1000;

const BLOCKED_PROPERTY_KEYS = new Set([
  "email",
  "loginemail",
  "forgotemail",
  "firstname",
  "lastname",
  "fullname",
  "displayname",
  "name",
  "nickname",
  "password",
  "confirmpassword",
  "verificationcode",
  "code",
  "token",
  "statetoken",
  "sessiontoken",
  "accesstoken",
  "refreshtoken",
  "apikey",
  "secret",
  "redirecturl",
  "phone",
  "phonenumber",
  "address",
  "search",
  "query",
  "q",
  "typedtext",
  "$eltext",
  "$inputvalue",
]);

const SENSITIVE_QUERY_KEYS = new Set([
  "email",
  "loginemail",
  "firstname",
  "lastname",
  "name",
  "password",
  "code",
  "verificationcode",
  "token",
  "statetoken",
  "sessiontoken",
  "accesstoken",
  "refreshtoken",
  "phone",
  "q",
  "query",
  "search",
]);

const EMAIL_VALUE_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

let initialized = false;
let enabled = false;
let lastIdentifiedId: string | null = null;

function isPlaceholderValue(value: string): boolean {
  const trimmed = value.trim();
  return !trimmed || (trimmed.startsWith("<") && trimmed.endsWith(">"));
}

function readPublicEnv(): { key: string; host: string } {
  const rawKey =
    (import.meta.env.PUBLIC_POSTHOG_KEY as string | undefined) ??
    (import.meta.env.PUBLIC_POSTHOG_PROJECT_TOKEN as string | undefined) ??
    "";
  const rawHost = (import.meta.env.PUBLIC_POSTHOG_HOST as string | undefined) ?? "";

  const key = rawKey.trim();
  const host = rawHost.trim() || DEFAULT_POSTHOG_HOST;
  return { key, host };
}

function normalizePropertyKey(key: string): string {
  return key.toLowerCase().replace(/[_-]/g, "");
}

function maskSensitiveUrlQuery(rawUrl: unknown): unknown {
  if (typeof rawUrl !== "string" || !rawUrl) return rawUrl;
  try {
    const parsed = new URL(rawUrl, "https://kix.local");
    let changed = false;
    for (const [key, val] of Array.from(parsed.searchParams.entries())) {
      if (SENSITIVE_QUERY_KEYS.has(normalizePropertyKey(key)) || EMAIL_VALUE_RE.test(val.trim())) {
        parsed.searchParams.set(key, "[REDACTED]");
        changed = true;
      }
    }
    if (!changed) return rawUrl;
    return rawUrl.startsWith("http") ? parsed.toString() : `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return rawUrl;
  }
}

function sanitizeArrayValue(items: unknown[]): unknown[] {
  return items.map((item) => {
    if (typeof item === "string" && EMAIL_VALUE_RE.test(item.trim())) {
      return "[REDACTED]";
    }
    if (Array.isArray(item)) {
      return sanitizeArrayValue(item);
    }
    if (item && typeof item === "object") {
      return sanitizeProperties(item as Record<string, unknown>);
    }
    return item;
  });
}

/** Remove PII keys, URL query secrets, and referrer URLs from a property or attribute map. */
export function sanitizeProperties<T extends Record<string, unknown>>(props: T): Record<string, unknown> {
  const cleaned: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(props)) {
    const normalizedKey = normalizePropertyKey(key);
    if (BLOCKED_PROPERTY_KEYS.has(normalizedKey)) {
      continue;
    }
    if (key === "$referrer" || key === "$initial_referrer") {
      cleaned[key] = typeof value === "string" && value && value !== "$direct" ? "[REDACTED]" : value;
      continue;
    }
    if (key === "$current_url" || key === "$initial_current_url") {
      cleaned[key] = maskSensitiveUrlQuery(value);
      continue;
    }
    if (typeof value === "string" && !/^[a-z]+:\/\//i.test(value.trim()) && EMAIL_VALUE_RE.test(value.trim())) {
      continue;
    }
    if (Array.isArray(value)) {
      cleaned[key] = sanitizeArrayValue(value);
      continue;
    }
    if (value && typeof value === "object") {
      cleaned[key] = sanitizeProperties(value as Record<string, unknown>);
      continue;
    }
    cleaned[key] = value;
  }
  return cleaned;
}

/**
 * PostHog `before_send` sanitizer.
 * Masks `$referrer` (and `$initial_referrer`), strips sensitive query params, and removes PII properties.
 */
export function sanitizeEvent(event: CaptureResult | null): CaptureResult | null {
  if (!event) return null;

  if (event.properties) {
    event.properties = sanitizeProperties(event.properties as Record<string, unknown>) as Properties;
  }

  if (event.$set && typeof event.$set === "object") {
    event.$set = sanitizeProperties(event.$set as Record<string, unknown>) as Properties;
  }
  if (event.$set_once && typeof event.$set_once === "object") {
    event.$set_once = sanitizeProperties(event.$set_once as Record<string, unknown>) as Properties;
  }

  return event;
}

/** PostHog `logs.beforeSend` sanitizer to ensure no PII or secrets enter structured logs. */
export function sanitizeLogRecord(record: CaptureLogOptions): CaptureLogOptions | null {
  if (!record || !record.body) return null;
  if (!record.attributes) return record;
  return {
    ...record,
    attributes: sanitizeProperties(record.attributes as Record<string, unknown>) as CaptureLogOptions["attributes"],
  };
}

/** Map Wix/form auth errors to safe non-PII diagnostic categories. */
export function classifyAuthErrorCategory(errorCode?: string, message?: string): AuthErrorCategory {
  const code = (errorCode ?? "").trim();
  switch (code) {
    case "invalidCredentials":
    case "invalidPassword":
      return "wrong-credentials";
    case "emailAlreadyExists":
      return "email-taken";
    case "invalidEmail":
      return "invalid-email";
    case "weakPassword":
      return "weak-password";
    case "resetPassword":
      return "reset-required";
    case "captchaRequired":
    case "missingCaptchaToken":
    case "invalidCaptchaToken":
      return "captcha";
    case "VERIFICATION_FAILED":
      return "bad-code";
    case "VERIFICATION_STATE_EXPIRED":
      return "code-expired";
    case "ALREADY_LOGGED_IN":
      return "already-logged-in";
    case "AUTH_SERVICE_ERROR":
    case "authRoutesMissing":
      return "service-error";
    default: {
      const lower = (message ?? "").toLowerCase();
      if (lower.includes("captcha")) return "captcha";
      if (lower.includes("expired")) return "code-expired";
      if (lower.includes("verification") || lower.includes("code")) return "bad-code";
      if (lower.includes("already exists")) return "email-taken";
      if (lower.includes("reset your password")) return "reset-required";
      if (lower.includes("wrong") || lower.includes("password") || lower.includes("credentials")) {
        return "wrong-credentials";
      }
      if (lower.includes("valid email")) return "invalid-email";
      return "unknown";
    }
  }
}

/** Initialize PostHog once in the browser when configured; fails silently if unconfigured or errored. */
export function initAnalytics(): boolean {
  if (typeof window === "undefined") return false;
  if (initialized) return enabled;
  initialized = true;

  try {
    const { key, host } = readPublicEnv();
    if (isPlaceholderValue(key)) {
      enabled = false;
      return false;
    }

    if ((posthog as unknown as { __loaded?: boolean }).__loaded) {
      enabled = true;
      return true;
    }

    posthog.init(key, {
      api_host: host,
      defaults: POSTHOG_DEFAULTS_DATE,
      person_profiles: "identified_only",
      mask_personal_data_properties: true,
      custom_personal_data_properties: [
        "email",
        "firstName",
        "lastName",
        "name",
        "password",
        "confirmPassword",
        "code",
        "verificationCode",
        "token",
        "stateToken",
        "sessionToken",
        "phone",
      ],
      mask_all_text: true,
      logs: {
        serviceName: "kix-web",
        captureConsoleLogs: false,
        beforeSend: sanitizeLogRecord,
      },
      before_send: sanitizeEvent,
    });

    enabled = true;
    return true;
  } catch {
    enabled = false;
    return false;
  }
}

/** Centralized typed analytics capture wrapper. All PostHog event tracking goes through here. */
export function track<K extends AnalyticsEventName>(
  event: K,
  properties: AnalyticsEventMap[K],
  options?: TrackOptions,
): void {
  if (typeof window === "undefined") return;
  try {
    if (!initAnalytics()) return;
    const safeProps = sanitizeProperties(properties as Record<string, unknown>) as Properties;
    posthog.capture(
      event,
      safeProps,
      options?.immediate ? { send_instantly: true, transport: "sendBeacon" } : undefined,
    );
  } catch {
    /* analytics failures must never block authentication, navigation, or UI */
  }
}

/** Associate the session pseudonymously with a Wix member ID (never email or name). */
export function identifyMember(memberId: string): void {
  if (typeof window === "undefined") return;
  const trimmed = memberId.trim();
  if (!trimmed || EMAIL_VALUE_RE.test(trimmed)) return;

  try {
    if (!initAnalytics()) return;
    if (lastIdentifiedId === trimmed) return;
    lastIdentifiedId = trimmed;
    posthog.identify(trimmed);
  } catch {
    /* ignore analytics errors */
  }
}

/** Reset pseudonymous analytics identity on sign out. */
export function resetAnalyticsIdentity(): void {
  if (typeof window === "undefined") return;
  lastIdentifiedId = null;
  try {
    if (!initAnalytics()) return;
    posthog.reset();
  } catch {
    /* ignore analytics errors */
  }
}

/** Emit an info-level structured diagnostic log (separate from analytics events). */
export function logAuthCompleted(fields: {
  auth_flow: AuthFlow;
  outcome: AuthSuccessOutcome;
}): void {
  if (typeof window === "undefined") return;
  try {
    if (!initAnalytics()) return;
    posthog.logger.info("authentication flow completed", {
      auth_flow: fields.auth_flow,
      outcome: fields.outcome,
    });
  } catch {
    /* ignore logging errors */
  }
}

/** Emit a warn-level structured diagnostic log (separate from analytics events). */
export function logAuthRejected(fields: {
  auth_flow: AuthFlow;
  error_category: AuthErrorCategory;
}): void {
  if (typeof window === "undefined") return;
  try {
    if (!initAnalytics()) return;
    posthog.logger.warn("authentication flow rejected", {
      auth_flow: fields.auth_flow,
      error_category: fields.error_category,
    });
  } catch {
    /* ignore logging errors */
  }
}

export type ThreeDErrorStage = "load" | "render" | "webgl";

/** Report a 3D viewer exception to PostHog error tracking with sanitized non-PII context. */
export function capture3dError(
  error: unknown,
  context: {
    product_id: string;
    product_slug: string;
    stage: ThreeDErrorStage;
  },
): void {
  if (typeof window === "undefined") return;
  try {
    if (!initAnalytics()) return;
    const err = error instanceof Error ? error : new Error(String(error ?? "Unknown 3D viewer error"));
    const safeProps = sanitizeProperties({
      feature: "3d_viewer",
      product_id: context.product_id,
      product_slug: context.product_slug,
      stage: context.stage,
    }) as Properties;
    posthog.captureException(err, safeProps);
  } catch {
    /* error tracking failures must never block fallback to product photos */
  }
}

/** Record that a Google OAuth redirect started so completion can be tracked after callback returns. */
export function markPendingGoogleSignIn(source: "sign-in" | "create-account"): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(
      PENDING_GOOGLE_SIGN_IN_KEY,
      JSON.stringify({ source, ts: Date.now() }),
    );
  } catch {
    /* ignore storage errors */
  }
}

/** Consume any recent Google OAuth sign-in marker once the session check settles. */
export function consumePendingGoogleSignIn(): { source: "sign-in" | "create-account" } | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(PENDING_GOOGLE_SIGN_IN_KEY);
    if (!raw) return null;
    window.sessionStorage.removeItem(PENDING_GOOGLE_SIGN_IN_KEY);
    const parsed = JSON.parse(raw) as { source?: unknown; ts?: unknown };
    const ts = typeof parsed.ts === "number" ? parsed.ts : 0;
    if (!ts || Date.now() - ts > PENDING_GOOGLE_MAX_AGE_MS) return null;
    const source = parsed.source === "create-account" ? "create-account" : "sign-in";
    return { source };
  } catch {
    return null;
  }
}
