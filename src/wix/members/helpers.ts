const PENDING_PROFILE_KEY = "kix.pendingProfileName";

export interface PendingProfileName {
  firstName: string;
  lastName: string;
}

/** Return a safe same-site path from `?returnTo=`, falling back to `fallback`. */
export function getSafeReturnTo(fallback = "/account"): string {
  if (typeof window === "undefined") return fallback;
  const raw = new URLSearchParams(window.location.search).get("returnTo");
  if (raw && raw.startsWith("/") && !raw.startsWith("//")) return raw;
  return fallback;
}

/** Store first/last name across the Wix OAuth callback redirect after signup. */
export function savePendingProfileName(firstName: string, lastName: string): void {
  if (typeof window === "undefined") return;
  const trimmedFirst = firstName.trim();
  const trimmedLast = lastName.trim();
  if (!trimmedFirst && !trimmedLast) return;
  try {
    window.sessionStorage.setItem(
      PENDING_PROFILE_KEY,
      JSON.stringify({ firstName: trimmedFirst, lastName: trimmedLast }),
    );
  } catch {
    /* ignore storage failures */
  }
}

/** Read and remove any pending signup profile name from sessionStorage. */
export function consumePendingProfileName(): PendingProfileName | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(PENDING_PROFILE_KEY);
    if (!raw) return null;
    window.sessionStorage.removeItem(PENDING_PROFILE_KEY);
    const parsed = JSON.parse(raw) as Partial<PendingProfileName>;
    const firstName = typeof parsed.firstName === "string" ? parsed.firstName.trim() : "";
    const lastName = typeof parsed.lastName === "string" ? parsed.lastName.trim() : "";
    return firstName && lastName ? { firstName, lastName } : null;
  } catch {
    return null;
  }
}

/** Clear any saved pending signup name (e.g. when signup fails). */
export function clearPendingProfileName(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(PENDING_PROFILE_KEY);
  } catch {
    /* ignore */
  }
}
