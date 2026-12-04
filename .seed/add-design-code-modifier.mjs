// Add an optional "Design Code" FREE_TEXT modifier to every Catalog V3 product in Wix Stores.
// Follows wix-manage Catalog V3 update rules: search/query -> get product (for revision + full modifiers) -> PATCH.
// Run from kix/ root: node .seed/add-design-code-modifier.mjs
import { makeCtx } from "../node_modules/@wix/agent-skills/skills/wix-headless-templates/storefront/seed/seed-storefront.mjs";

const API = "https://www.wixapis.com";
const MODIFIER_NAME = "Design Code";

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

async function listAllProducts(ctx) {
  const items = [];
  let cursor = undefined;
  do {
    const res = await req(ctx, "/stores/v3/products/query", {
      method: "POST",
      body: {
        query: {
          cursorPaging: { limit: 100, ...(cursor ? { cursor } : {}) },
        },
      },
    });
    for (const p of res.products ?? []) items.push(p);
    cursor = res.pagingMetadata?.cursors?.next || undefined;
  } while (cursor);
  return items;
}

async function main() {
  const ctx = await makeCtx();
  const list = await listAllProducts(ctx);
  console.log(`Found ${list.length} products in Catalog V3.`);

  let updated = 0;
  let skipped = 0;

  for (const summary of list) {
    const { product } = await req(ctx, `/stores/v3/products/${summary.id}`);
    const existingModifiers = Array.isArray(product.modifiers) ? product.modifiers : [];
    const hasDesignCode = existingModifiers.some(
      (m) =>
        String(m.name || "").trim().toLowerCase() === MODIFIER_NAME.toLowerCase() ||
        String(m.freeTextSettings?.title || "").trim().toLowerCase() === MODIFIER_NAME.toLowerCase(),
    );

    if (hasDesignCode) {
      skipped++;
      const mod = existingModifiers.find(
        (m) => String(m.name || "").trim().toLowerCase() === MODIFIER_NAME.toLowerCase(),
      );
      console.log(`- [SKIP] ${product.name} (${product.id}) already has Design Code (key=${mod?.freeTextSettings?.key ?? mod?.key ?? "?"})`);
      continue;
    }

    const nextModifiers = [
      ...existingModifiers,
      {
        name: MODIFIER_NAME,
        mandatory: false,
        modifierRenderType: "FREE_TEXT",
        freeTextSettings: {
          title: MODIFIER_NAME,
          maxCharCount: 64,
        },
      },
    ];

    const patchRes = await req(ctx, `/stores/v3/products/${product.id}`, {
      method: "PATCH",
      body: {
        product: {
          id: product.id,
          revision: product.revision,
          modifiers: nextModifiers,
        },
      },
    });

    updated++;
    const createdMod = (patchRes.product?.modifiers ?? []).find(
      (m) => String(m.name || "").trim().toLowerCase() === MODIFIER_NAME.toLowerCase(),
    );
    console.log(
      `- [UPDATED] ${product.name} (${product.id}) -> key=${createdMod?.freeTextSettings?.key ?? createdMod?.key ?? "?"}, mandatory=${createdMod?.mandatory}`,
    );
  }

  console.log(`Done. Updated: ${updated}, Skipped: ${skipped}.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
