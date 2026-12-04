// Read-only: print one ProductModels item + collection schema summary.
import { makeCtx } from "../node_modules/@wix/agent-skills/skills/wix-headless-templates/storefront/seed/seed-storefront.mjs";

const API = "https://www.wixapis.com";
const id = process.argv[2] ?? "74e558bf-e0b5-4b24-b901-7e1ce8e28545";

async function req(ctx, path) {
  const res = await fetch(API + path, {
    headers: {
      Authorization: `Bearer ${ctx.token}`,
      "wix-site-id": ctx.siteId,
      "Content-Type": "application/json",
    },
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`GET ${path} -> ${res.status}: ${JSON.stringify(json).slice(0, 800)}`);
  return json;
}

const ctx = makeCtx({ cwd: process.cwd() });
const col = await req(ctx, "/wix-data/v2/collections/ProductModels");
console.log("SCHEMA", JSON.stringify(col.collection.fields.map((f) => ({
  key: f.key,
  type: f.type,
  element: f.typeMetadata?.array?.elementType,
  object: f.typeMetadata?.object?.fields?.map((o) => `${o.key}:${o.type}`),
})), null, 2));
const item = await req(ctx, `/wix-data/v2/items/${encodeURIComponent(id)}?dataCollectionId=ProductModels`);
console.log("ITEM", JSON.stringify(item.dataItem, null, 2));
