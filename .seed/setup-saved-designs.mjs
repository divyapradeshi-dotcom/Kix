// Create (or update) the SavedDesigns CMS collection in Wix Data.
// Member-owned: SITE_MEMBER insert; SITE_MEMBER_AUTHOR read, update, remove.
// Run from kix/ root: node .seed/setup-saved-designs.mjs
import { makeCtx } from "../node_modules/@wix/agent-skills/skills/wix-headless-templates/storefront/seed/seed-storefront.mjs";

const API = "https://www.wixapis.com";
const COLLECTION = "SavedDesigns";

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
  const text = await res.text();
  let json = {};
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    json = { raw: text.slice(0, 500) };
  }
  if (!res.ok) {
    const err = new Error(`${method} ${path} -> ${res.status}: ${JSON.stringify(json).slice(0, 1200)}`);
    err.status = res.status;
    err.body = json;
    throw err;
  }
  return json;
}

const COLLECTION_FIELDS = [
  { key: "productId", displayName: "Product ID", type: "TEXT", required: true },
  { key: "productSlug", displayName: "Product Slug", type: "TEXT", required: true },
  { key: "productName", displayName: "Product Name", type: "TEXT" },
  { key: "designName", displayName: "Design Name", type: "TEXT" },
  { key: "baseColorChoiceId", displayName: "Base Color Choice ID", type: "TEXT" },
  { key: "baseColorName", displayName: "Base Color Name", type: "TEXT" },
  { key: "zonesJson", displayName: "Zone Colors JSON", type: "TEXT" },
  { key: "productImage", displayName: "Product Image", type: "TEXT" },
];

async function main() {
  const ctx = makeCtx({ cwd: process.cwd() });
  try {
    const existing = await req(ctx, `/wix-data/v2/collections/${encodeURIComponent(COLLECTION)}`);
    const have = new Set((existing.collection?.fields ?? []).map((f) => f.key));
    const missing = COLLECTION_FIELDS.filter((f) => !have.has(f.key));
    for (const field of missing) {
      await req(ctx, "/wix-data/v2/collections/create-field", {
        method: "POST",
        body: { dataCollectionId: COLLECTION, field },
      });
      console.log(`collection: added field ${field.key}`);
    }
    console.log(`collection: ${COLLECTION} already exists (${have.size} fields, added ${missing.length})`);
    return;
  } catch (e) {
    if (e.status !== 404 && !/not found/i.test(String(e.message))) throw e;
  }

  await req(ctx, "/wix-data/v2/collections", {
    method: "POST",
    body: {
      collection: {
        id: COLLECTION,
        displayName: "Saved Designs",
        displayField: "designName",
        fields: COLLECTION_FIELDS,
        permissions: {
          insert: "SITE_MEMBER",
          update: "SITE_MEMBER_AUTHOR",
          remove: "SITE_MEMBER_AUTHOR",
          read: "SITE_MEMBER_AUTHOR",
        },
      },
    },
  });
  console.log(`collection: created ${COLLECTION} with ${COLLECTION_FIELDS.length} fields`);
}

await main();
