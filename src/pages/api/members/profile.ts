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

  let payload: {
    firstName?: unknown;
    lastName?: unknown;
    nickname?: unknown;
    phone?: unknown;
    photoUrl?: unknown;
  } | null = null;
  try {
    payload = (await request.json()) as {
      firstName?: unknown;
      lastName?: unknown;
      nickname?: unknown;
      phone?: unknown;
      photoUrl?: unknown;
    };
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

  const hasNickname = typeof payload?.nickname === "string";
  const nickname = hasNickname ? (payload?.nickname as string).trim() : "";
  if (nickname.length > 80) {
    return json({ error: "Display name must be 80 characters or fewer." }, 400);
  }

  const hasPhone = typeof payload?.phone === "string";
  const phone = hasPhone ? (payload?.phone as string).trim() : "";
  if (phone && !/^[+\d\s().-]{7,24}$/.test(phone)) {
    return json({ error: "Enter a valid phone number." }, 400);
  }

  const hasPhotoUrl = typeof payload?.photoUrl === "string";
  const photoUrl = hasPhotoUrl ? (payload?.photoUrl as string).trim() : "";
  if (photoUrl) {
    try {
      const parsed = new URL(photoUrl);
      if (parsed.protocol !== "https:") {
        return json({ error: "Profile image URL must use https://." }, 400);
      }
    } catch {
      return json({ error: "Enter a valid profile image URL." }, 400);
    }
  }

  const fullName = `${firstName} ${lastName}`.trim();
  const prevFull = [currentRaw?.contact?.firstName, currentRaw?.contact?.lastName]
    .filter(Boolean)
    .join(" ")
    .trim();
  const existingNickname = String(currentRaw?.profile?.nickname ?? "").trim();
  const shouldSyncNickname = !existingNickname || existingNickname === prevFull;
  const currentResolvedPhoto = imgSrc(currentRaw?.profile?.photo, 200, 200);

  const profilePatch: Record<string, unknown> = {};
  if (hasNickname) {
    profilePatch.nickname = nickname || fullName;
  } else if (shouldSyncNickname) {
    profilePatch.nickname = fullName;
  }
  if (hasPhotoUrl && photoUrl !== currentResolvedPhoto) {
    profilePatch.photo = photoUrl ? { url: photoUrl } : {};
  }

  try {
    const elevatedUpdate = auth.elevate(members.updateMember);
    const updated = await elevatedUpdate(id, {
      contact: {
        firstName,
        lastName,
        ...(hasPhone ? { phones: phone ? [phone] : [] } : {}),
      },
      ...(Object.keys(profilePatch).length > 0 ? { profile: profilePatch } : {}),
    });

    const updatedRaw = ((updated as Raw)?.member ?? updated) as Raw;
    return json({ member: toCurrentMember(updatedRaw, imgSrc) });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Could not update your profile.";
    return json({ error: msg }, 502);
  }
};
