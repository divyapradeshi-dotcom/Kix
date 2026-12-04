// Read-only: list collections whose id/display name mentions model, with their fields.
import { makeCtx } from "../node_modules/@wix/agent-skills/skills/wix-headless-templates/storefront/seed/seed-storefront.mjs";

const API = "https://www.wixapis.com";

async function req(ctx, path, { method = "GET", body } = {}) {
  const res = await fetch(API + path, {
    method,
    headers: {
      Authorization: `Bearer ${ctx.token}`,
      "wix-site-id": ctx.siteId,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status}: ${JSON.stringify(json).slice(0, 800)}`);
  return json;
}

const ctx = makeCtx({ cwd: process.cwd() });
const collections = await req(ctx, "/wix-data/v2/collections");
const all = collections.collections ?? [];
console.log("TOTAL COLLECTIONS", all.length);
for (const c of all) {
  if (/model/i.test(`${c.id} ${c.displayName}`)) {
    console.log(JSON.stringify({
      id: c.id,
      displayName: c.displayName,
      collectionType: c.collectionType,
      ownerAppId: c.ownerAppId,
      capabilities: c.capabilities,
      fields: (c.fields ?? []).map((f) => ({
        key: f.key,
        type: f.type,
        elementType: f.typeMetadata?.array?.elementType,
        objectFields: f.typeMetadata?.object?.fields?.map((o) => `${o.key}:${o.type}`),
        displayName: f.displayName,
      })),
    }, null, 2));
  }
}
console.log("ALL IDS", all.map((c) => c.id).join(" | "));
