// Read-only probe: existing CMS collections + live product/color choice ids.
import { makeCtx, readAllProducts } from "../node_modules/@wix/agent-skills/skills/wix-headless-templates/storefront/seed/seed-storefront.mjs";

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
console.log("site", ctx.siteId);

// CMS collections
const collections = await req(ctx, "/wix-data/v2/collections");
const wanted = (collections.collections ?? []).filter((c) =>
  /model|product/i.test(`${c.id} ${c.displayName}`),
);
console.log("COLLECTIONS", JSON.stringify(wanted, null, 2).slice(0, 12000));

// Products + Color choice ids
const products = await readAllProducts(ctx);
const out = [];
for (const p of products) {
  const detail = await req(
    ctx,
    `/stores/v3/products/${p.id}?fields=PRODUCT_CHOICES_MEDIA_REFERENCES&fields=VARIANT_OPTION_CHOICE_NAMES`,
  );
  const pr = detail.product;
  const color = (pr.options ?? []).find((o) => o.name === "Color");
  out.push({
    id: pr.id,
    name: pr.name,
    slug: pr.slug,
    colors: (color?.choicesSettings?.choices ?? []).map((c) => ({ choiceId: c.choiceId, name: c.name, hex: c.colorCode })),
  });
}
console.log("PRODUCTS", JSON.stringify(out, null, 2));
