// Read-only: write live product ids + color choice ids for all catalog products.
import { writeFileSync } from "node:fs";
import { makeCtx, readAllProducts } from "../node_modules/@wix/agent-skills/skills/wix-headless-templates/storefront/seed/seed-storefront.mjs";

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
  if (!res.ok) throw new Error(`GET ${path} -> ${res.status}: ${JSON.stringify(json).slice(0, 800)}`);
  return json;
}

const ctx = makeCtx({ cwd: process.cwd() });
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
    colors: (color?.choicesSettings?.choices ?? []).map((c) => ({
      choiceId: c.choiceId,
      name: c.name,
      hex: c.colorCode,
    })),
  });
}
out.sort((a, b) => a.slug.localeCompare(b.slug));
writeFileSync(".seed/model-seed-live-products.json", JSON.stringify(out, null, 2));
console.log("products", out.length);
for (const p of out) console.log(p.slug, p.id, p.colors.map((c) => `${c.name}=${c.choiceId}`).join(" | "));
