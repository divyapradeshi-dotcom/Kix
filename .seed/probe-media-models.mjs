// Read-only: look for existing GLB/model files in Wix Media.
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
for (const search of ["model.glb", "kix-model", "glb"]) {
  try {
    const r = await req(ctx, "/site-media/v1/files/search", {
      search,
      rootFolder: "MEDIA_ROOT",
      paging: { limit: 50 },
    });
    console.log("SEARCH", search, "->", (r.files ?? []).length);
    for (const f of r.files ?? []) {
      console.log(" ", f.id, f.mediaType, f.operationStatus, f.displayName, f.url);
    }
  } catch (e) {
    console.log("SEARCH", search, "FAILED", e.message.slice(0, 300));
  }
}
