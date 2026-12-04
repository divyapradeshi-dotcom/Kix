// Read-only: list recent Media Manager files.
import { makeCtx } from "../node_modules/@wix/agent-skills/skills/wix-headless-templates/storefront/seed/seed-storefront.mjs";

const API = "https://www.wixapis.com";

async function req(ctx, path) {
  const res = await fetch(API + path, {
    headers: {
      Authorization: `Bearer ${ctx.token}`,
      "wix-site-id": ctx.siteId,
      "Content-Type": "application/json",
    },
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`GET ${path} -> ${res.status}: ${JSON.stringify(json).slice(0, 500)}`);
  return json;
}

const ctx = makeCtx({ cwd: process.cwd() });
let cursor;
let total = 0;
for (let page = 0; page < 10; page++) {
  const qs = new URLSearchParams({
    parentFolderId: "media-root",
    "sort.fieldName": "updatedDate",
    "sort.order": "DESC",
    "paging.limit": "100",
  });
  if (cursor) qs.set("paging.cursor", cursor);
  const r = await req(ctx, `/site-media/v1/files?${qs}`);
  const files = r.files ?? [];
  total += files.length;
  for (const f of files) {
    if (/glb|model|kix/i.test(`${f.displayName} ${f.id}`)) {
      console.log("MATCH", f.id, f.mediaType, f.operationStatus, f.displayName, f.url);
    }
  }
  cursor = r.pagingMetadata?.cursors?.next;
  if (!cursor) break;
}
console.log("TOTAL SCANNED", total);
