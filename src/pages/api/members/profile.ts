import type { APIRoute } from "astro";
import { auth } from "@wix/essentials";
import { members } from "@wix/members";
import { imgSrc } from "../../../wix/media";
import { MEMBER_FIELDSETS, memberId, toCurrentMember, type Raw } from "../../../wix/members/members-core";

export const prerender = false;

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

export const POST: APIRoute = async ({ request }) => {
  let currentRaw: Raw | undefined;
  try {
    const currentRes = await members.getCurrentMember({ fieldsets: [...MEMBER_FIELDSETS] as any });
    currentRaw = currentRes.member as Raw | undefined;
  } catch {
    return json({ error: "Sign in to update your profile." }, 401);
  }

  const id = memberId(currentRaw);
  if (!id) {
    return json({ error: "Sign in to update your profile." }, 401);
  }

  let payload: { firstName?: unknown; lastName?: unknown } | null = null;
  try {
    payload = (await request.json()) as { firstName?: unknown; lastName?: unknown };
  } catch {
    return json({ error: "Invalid request body." }, 400);
  }

  const firstName = typeof payload?.firstName === "string" ? payload.firstName.trim() : "";
  const lastName = typeof payload?.lastName === "string" ? payload.lastName.trim() : "";
  if (!firstName || !lastName) {
    return json({ error: "Enter both your first and last name." }, 400);
  }
  if (firstName.length > 80 || lastName.length > 80) {
    return json({ error: "Name fields must be 80 characters or fewer." }, 400);
  }

  const fullName = `${firstName} ${lastName}`.trim();
  const prevFull = [currentRaw?.contact?.firstName, currentRaw?.contact?.lastName]
    .filter(Boolean)
    .join(" ")
    .trim();
  const existingNickname = String(currentRaw?.profile?.nickname ?? "").trim();
  const shouldSyncNickname = !existingNickname || existingNickname === prevFull;

  try {
    const elevatedUpdate = auth.elevate(members.updateMember);
    const updated = await elevatedUpdate(id, {
      contact: { firstName, lastName },
      ...(shouldSyncNickname ? { profile: { nickname: fullName } } : {}),
    });

    const updatedRaw = ((updated as Raw)?.member ?? updated) as Raw;
    return json({ member: toCurrentMember(updatedRaw, imgSrc) });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Could not update your profile.";
    return json({ error: msg }, 502);
  }
};
