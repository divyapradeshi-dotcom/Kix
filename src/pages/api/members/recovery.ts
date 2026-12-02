import type { APIRoute } from "astro";
import { fetchWithAuth } from "@wix/sdk/context";

export const prerender = false;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

export const POST: APIRoute = async ({ request, url }) => {
  let payload: { email?: unknown } | null = null;
  try {
    payload = (await request.json()) as { email?: unknown };
  } catch {
    return json({ error: "Invalid request body." }, 400);
  }

  const email = typeof payload?.email === "string" ? payload.email.trim() : "";
  if (!email || !EMAIL_RE.test(email)) {
    return json({ error: "Enter a valid email address." }, 400);
  }

  const clientId = import.meta.env.WIX_CLIENT_ID;
  const redirect =
    typeof clientId === "string" && clientId
      ? { url: new URL("/sign-in", url.origin).href, clientId }
      : { url: new URL("/sign-in", url.origin).href };

  try {
    const res = await fetchWithAuth("https://www.wixapis.com/_api/iam/recovery/v1/send-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, redirect }),
    });

    if (res.ok || res.status === 404) {
      // Return ok on 404 as well so recovery does not enumerate registered addresses.
      return json({ ok: true });
    }

    const errBody = (await res.json().catch(() => null)) as { message?: string } | null;
    return json(
      { error: errBody?.message ?? "Could not send password recovery email right now." },
      res.status >= 400 && res.status < 500 ? res.status : 502,
    );
  } catch {
    return json({ error: "Could not reach Wix to send recovery email. Try again." }, 502);
  }
};
