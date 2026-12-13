// Member session state — a module-scope store, deliberately NOT a React context.
// A context can't span Astro islands (each island is its own React root); a module
// singleton is shared by every island in the page bundle, and works identically in a
// single-root SPA. Consume it through useMember() (hooks/), or subscribe directly.
import {
  classifyAuthErrorCategory,
  consumePendingGoogleSignIn,
  identifyMember,
  logAuthCompleted,
  logAuthRejected,
  resetAnalyticsIdentity,
  track,
} from "../../scripts/analytics";
import { fetchCurrentMember, updateMemberProfile, type UpdateMemberProfileInput } from "./members";
import {
  loggedInHint,
  loginMember,
  logoutMember,
  registerMember,
  verifyMemberEmail,
  type LoginOptions,
  type LoginResult,
} from "./auth";
import type { CurrentMember } from "./types";

export interface MemberState {
  member: CurrentMember | null;
  /** True for a logged-in member — can be true with `member` null when the Members Area app is absent. */
  loggedIn: boolean;
  /** True until the first session read settles — render skeletons, not the logged-out state. */
  loading: boolean;
  /** Last failed operation's message — render it; a new operation clears it. */
  error: string | null;
}

const EMPTY: MemberState = {
  member: null,
  loggedIn: false,
  loading: true,
  error: null,
};

let state: MemberState = EMPTY;
const listeners = new Set<() => void>();
let started = false;
let loggingOut = false;

function settlePendingGoogleSignIn(loggedIn: boolean): void {
  const pendingGoogle = consumePendingGoogleSignIn();
  if (!pendingGoogle) return;
  if (loggedIn) {
    track("member_sign_in_completed", { method: "google", outcome: "session" });
    logAuthCompleted({ auth_flow: "sign-in", outcome: "redirect" });
  } else {
    logAuthRejected({ auth_flow: "sign-in", error_category: "unknown" });
  }
}

function setState(patch: Partial<MemberState>): void {
  state = { ...state, ...patch };
  for (const l of listeners) l();
}

export function getMemberState(): MemberState {
  return state;
}

/** Adopt an SSR-resolved member (Astro island props) so no client re-fetch happens. */
export function hydrateMember(member: CurrentMember | null): void {
  if (started) return;
  started = true;
  const loggedIn = member !== null;
  state = { member, loggedIn, loading: false, error: null };
  if (member?.id) identifyMember(member.id);
  settlePendingGoogleSignIn(loggedIn);
}

export function subscribeMember(fn: (state: MemberState) => void): () => void {
  const listener = (): void => { try { fn(getMemberState()); } catch (e) { console.error("member-store listener failed", e); } };
  listeners.add(listener);
  // First subscriber triggers the initial session read (browser only — SSR renders `loading`).
  if (!started && typeof window !== "undefined") {
    started = true;
    void refreshMember();
  }
  return () => listeners.delete(listener);
}

/** Re-read the session — call after anything that may have changed it. */
export async function refreshMember(): Promise<void> {
  setState({ loading: true, error: null });
  const hint = loggedInHint();
  if (hint === false) {
    setState({ member: null, loggedIn: false, loading: false });
    if (consumePendingGoogleSignIn()) {
      logAuthRejected({ auth_flow: "sign-in", error_category: "unknown" });
    }
    return;
  }
  // hint true → read the profile (null = profile data missing, still logged in).
  // hint null (ambient) → the member read IS the session check: null = anonymous.
  const member = await fetchCurrentMember();
  const loggedIn = hint ?? member !== null;
  setState({ member, loggedIn, loading: false });
  if (member?.id) identifyMember(member.id);
  settlePendingGoogleSignIn(loggedIn);
}

type AuthActionKind = "sign-in" | "create-account" | "email_verification";

function recordAuthActionOutcome(
  kind: AuthActionKind,
  result: LoginResult,
  verificationSource?: "sign-in" | "create-account" | "email_verification",
): void {
  const hasRedirect = Boolean(result.redirectUrl);
  if (kind === "sign-in") {
    if (result.state === "SUCCESS") {
      track(
        "member_sign_in_completed",
        { method: "email", outcome: hasRedirect ? "redirect" : "session" },
        { immediate: hasRedirect },
      );
      logAuthCompleted({ auth_flow: "sign-in", outcome: "redirect" });
    } else if (result.state === "EMAIL_VERIFICATION_REQUIRED") {
      logAuthCompleted({ auth_flow: "sign-in", outcome: "verify-email" });
    } else if (result.state === "OWNER_APPROVAL_REQUIRED") {
      logAuthCompleted({ auth_flow: "sign-in", outcome: "pending-approval" });
    } else {
      logAuthRejected({
        auth_flow: "sign-in",
        error_category: classifyAuthErrorCategory(result.errorCode, result.error),
      });
    }
    return;
  }

  if (kind === "create-account") {
    if (result.state === "SUCCESS") {
      track("member_registration_submitted", { outcome: "redirect" }, { immediate: hasRedirect });
      logAuthCompleted({ auth_flow: "create-account", outcome: "redirect" });
    } else if (result.state === "EMAIL_VERIFICATION_REQUIRED") {
      track("member_registration_submitted", { outcome: "verify-email" });
      logAuthCompleted({ auth_flow: "create-account", outcome: "verify-email" });
    } else if (result.state === "OWNER_APPROVAL_REQUIRED") {
      track("member_registration_submitted", { outcome: "pending-approval" });
      logAuthCompleted({ auth_flow: "create-account", outcome: "pending-approval" });
    } else {
      logAuthRejected({
        auth_flow: "create-account",
        error_category: classifyAuthErrorCategory(result.errorCode, result.error),
      });
    }
    return;
  }

  if (result.state === "SUCCESS") {
    track(
      "email_verification_completed",
      {
        auth_flow: verificationSource ?? "email_verification",
        outcome: hasRedirect ? "redirect" : "session",
      },
      { immediate: hasRedirect },
    );
    logAuthCompleted({ auth_flow: "email_verification", outcome: "redirect" });
  } else if (result.state === "OWNER_APPROVAL_REQUIRED") {
    track("email_verification_completed", {
      auth_flow: verificationSource ?? "email_verification",
      outcome: "pending-approval",
    });
    logAuthCompleted({ auth_flow: "email_verification", outcome: "pending-approval" });
  } else {
    logAuthRejected({
      auth_flow: "email_verification",
      error_category: classifyAuthErrorCategory(result.errorCode, result.error),
    });
  }
}

async function runLogin(
  kind: AuthActionKind,
  action: () => Promise<LoginResult>,
  verificationSource?: "sign-in" | "create-account" | "email_verification",
): Promise<LoginResult> {
  try {
    const result = await action();
    recordAuthActionOutcome(kind, result, verificationSource);
    // Managed Astro: the session is written by the callback the browser is about to visit; navigate
    // and do nothing else here (the page unloads). Manual: the tokens are already in place — re-read.
    if (result.state === "SUCCESS" && result.redirectUrl) {
      window.location.assign(result.redirectUrl);
      return result;
    }
    if (result.state === "SUCCESS") await refreshMember();
    if (result.state === "FAILURE")
      setState({
        error: result.error ?? result.errorCode ?? "Could not log in.",
      });
    return result;
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    logAuthRejected({
      auth_flow: kind,
      error_category: classifyAuthErrorCategory(undefined, message),
    });
    setState({ error: message });
    throw e;
  }
}

/**
 * Submit the branded in-app sign-in form. `returnTo` is where a SUCCESS lands (managed Astro: the
 * callback's destination; the caller navigates itself otherwise).
 */
export function login(email: string, password: string, options?: LoginOptions): Promise<LoginResult> {
  return runLogin("sign-in", () => loginMember(email, password, options));
}

/** Submit the branded in-app sign-up form (names only where PROFILE_ON_SIGNUP is true). */
export function register(
  email: string,
  password: string,
  profile?: { firstName?: string; lastName?: string },
  options?: LoginOptions,
): Promise<LoginResult> {
  return runLogin("create-account", () => registerMember(email, password, profile, options));
}

/** Finish an email-verification branch from the same in-app form. */
export function verifyEmail(
  code: string,
  options?: { authFlow?: "sign-in" | "create-account" | "email_verification" },
): Promise<LoginResult> {
  return runLogin("email_verification", () => verifyMemberEmail(code), options?.authFlow);
}

/** Log out (navigates away); local state resets for the instant before the redirect lands. */
export async function logout(
  returnTo?: string,
  options?: { location?: "header" | "account" | "auth" },
): Promise<void> {
  if (loggingOut) return;
  loggingOut = true;
  track(
    "member_sign_out_requested",
    { location: options?.location ?? "account" },
    { immediate: true },
  );
  resetAnalyticsIdentity();
  setState({ member: null, loggedIn: false });
  try {
    await logoutMember(returnTo);
  } catch (e) {
    loggingOut = false;
    setState({ error: e instanceof Error ? e.message : String(e) });
    throw e;
  }
}

/** Update the signed-in member's profile details and refresh store state. */
export async function updateProfile(input: UpdateMemberProfileInput): Promise<{ ok: boolean; error?: string }> {
  setState({ error: null });
  const res = await updateMemberProfile(input);
  if (res.member) {
    setState({ member: res.member, loggedIn: true, loading: false, error: null });
    if (res.member.id) identifyMember(res.member.id);
    return { ok: true };
  }
  const error = res.error ?? "Could not update your profile.";
  setState({ error });
  return { ok: false, error };
}
