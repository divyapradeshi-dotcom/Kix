// Idempotent Kix catalog seed following .seed/kix-assets/kix-catalog/README.md (3D models excluded).
// Run from kix/ root: node .seed/seed-kix-catalog.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import {
  makeCtx,
  readAllProducts,
  addProductsToCategories,
  attachProductImages,
  linkChoiceImages,
} from "../node_modules/@wix/agent-skills/skills/wix-headless-templates/storefront/seed/seed-storefront.mjs";
import { mkDesc } from "../node_modules/@wix/agent-skills/skills/wix-headless-templates/storefront/seed/seed-storefront-plan.mjs";
import { resolveItemImagesDetailed } from "../node_modules/@wix/agent-skills/skills/wix-headless-templates/shared/seed/images.mjs";

const API = "https://www.wixapis.com";
const STORES_APP_ID = "215238eb-22a5-4c36-9e7b-e7c08025e04e";
const CATALOG_DIR = resolve(".seed/kix-assets/kix-catalog");

async function req(ctx, path, { method = "POST", body } = {}) {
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
  if (!res.ok) {
    throw new Error(`${method} ${path} -> ${res.status}: ${JSON.stringify(json).slice(0, 500)}`);
  }
  return json;
}

async function queryAllCategories(ctx) {
  const r = await req(ctx, "/categories/v1/categories/query", {
    body: {
      treeReference: { appNamespace: "@wix/stores", treeKey: null },
      returnNonVisibleCategories: true,
      fields: ["BREADCRUMBS_INFO"],
      query: { cursorPaging: { limit: 100 } },
    },
  });
  return r.categories ?? [];
}

async function main() {
  const ctx = makeCtx({ cwd: process.cwd() });
  const catalog = JSON.parse(readFileSync(join(CATALOG_DIR, "catalog.json"), "utf8"));

  // 1. Resolve & upload the 5 category images
  const catsWithImg = catalog.categories.filter((c) => c.image);
  const catImgResults = await resolveItemImagesDetailed(
    ctx,
    catsWithImg.map((c) => ({
      path: join(CATALOG_DIR, c.image),
      displayName: `kix-cat-${c.slug}.png`,
    })),
  );
  const catImgBySlug = new Map();
  const catImageFailures = [];
  catsWithImg.forEach((c, i) => {
    const r = catImgResults[i];
    if (r?.file) catImgBySlug.set(c.slug, r.file);
    else catImageFailures.push({ slug: c.slug, error: r?.error ?? "upload failed" });
  });

  // 2. Create categories (top-level first, then Sports children, sequentially to avoid tree revision 409)
  const existingCats = await queryAllCategories(ctx);
  const catBySlug = new Map(existingCats.map((c) => [c.slug, c]));
  const topLevel = catalog.categories.filter((c) => !c.parent);
  const children = catalog.categories.filter((c) => c.parent);
  const createdCats = [];
  const reusedCats = [];

  for (const c of [...topLevel, ...children]) {
    const parentId = c.parent ? catBySlug.get(c.parent)?.id : undefined;
    if (c.parent && !parentId) {
      throw new Error(`Missing parent category "${c.parent}" for "${c.slug}"`);
    }
    const existing =
      catBySlug.get(c.slug) ??
      existingCats.find(
        (ec) => ec.name === c.name && (ec.parentCategory?.id ?? null) === (parentId ?? null),
      );
    if (existing) {
      catBySlug.set(c.slug, existing);
      reusedCats.push({ id: existing.id, name: existing.name, slug: existing.slug, parentId: existing.parentCategory?.id ?? null });
      continue;
    }
    const img = catImgBySlug.get(c.slug);
    const body = {
      category: {
        name: c.name,
        slug: c.slug,
        visible: true,
        ...(parentId ? { parentCategory: { id: parentId } } : {}),
        ...(img ? { image: { id: img.id, url: img.url } } : {}),
      },
      treeReference: { appNamespace: "@wix/stores", treeKey: null },
    };
    const r = await req(ctx, "/categories/v1/categories", { body });
    const created = r.category;
    catBySlug.set(c.slug, created);
    createdCats.push({ id: created.id, name: created.name, slug: created.slug, parentId: created.parentCategory?.id ?? null });
  }

  // 3. Load all 12 product.json files
  const productPlans = catalog.products.map((entry) =>
    JSON.parse(readFileSync(join(CATALOG_DIR, "products", entry.slug, "product.json"), "utf8")),
  );
  const planNames = new Set(productPlans.map((p) => p.name));
  const planSlugs = new Set(productPlans.map((p) => p.slug));

  const existingAll = await readAllProducts(ctx);
  const preexisting = existingAll.filter((p) => !planNames.has(p.name) && !planSlugs.has(p.slug));
  const existingBySlug = new Map(existingAll.map((p) => [p.slug, p]));
  const existingByName = new Map(existingAll.map((p) => [p.name, p]));

  const toCreate = [];
  const productBySlug = new Map();
  for (const p of productPlans) {
    const hit = existingBySlug.get(p.slug) ?? existingByName.get(p.name);
    if (hit) productBySlug.set(p.slug, hit);
    else toCreate.push(p);
  }

  // 4. Bulk create missing products with variants & inventory (inStock: true)
  const createFailures = [];
  let inventoryErrors = null;
  if (toCreate.length) {
    const payload = {
      returnEntity: true,
      products: toCreate.map((p, i) => {
        const sizeOptionName = p.options.sizeOptionName || "Size";
        return {
          name: p.name,
          slug: p.slug,
          productType: "PHYSICAL",
          physicalProperties: {},
          visible: true,
          visibleInPos: true,
          description: mkDesc(p.descriptionHtml, i),
          options: [
            {
              name: "Color",
              optionRenderType: "SWATCH_CHOICES",
              choicesSettings: {
                choices: p.options.colors.map((c) => ({
                  choiceType: "ONE_COLOR",
                  name: c.name,
                  colorCode: c.hex,
                })),
              },
            },
            {
              name: sizeOptionName,
              optionRenderType: "TEXT_CHOICES",
              choicesSettings: {
                choices: p.options.sizes.map((s) => ({
                  choiceType: "CHOICE_TEXT",
                  name: s,
                })),
              },
            },
          ],
          modifiers: (p.customTextFields ?? []).map((f) => ({
            name: f.title,
            mandatory: Boolean(f.required),
            modifierRenderType: "FREE_TEXT",
            freeTextSettings: {
              title: f.title,
              ...(f.maxLength ? { maxCharCount: f.maxLength } : {}),
            },
          })),
          infoSections: (p.infoSections ?? []).map((s, n) => ({
            uniqueName: `${p.slug}-${s.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
            title: s.title,
            description: mkDesc(s.html, `info-${i}-${n}`),
          })),
          variantsInfo: {
            variants: p.variants.map((v) => ({
              choices: [
                {
                  optionChoiceNames: {
                    optionName: "Color",
                    choiceName: v.color,
                    renderType: "SWATCH_CHOICES",
                  },
                },
                {
                  optionChoiceNames: {
                    optionName: sizeOptionName,
                    choiceName: v.size,
                    renderType: "TEXT_CHOICES",
                  },
                },
              ],
              price: {
                actualPrice: { amount: String(v.price) },
                ...(v.compareAtPrice != null
                  ? { compareAtPrice: { amount: String(v.compareAtPrice) } }
                  : {}),
              },
              visible: true,
              physicalProperties: {},
              inventoryItem: { inStock: true },
            })),
          },
        };
      }),
    };

    const res = await req(ctx, "/stores/v3/bulk/products-with-inventory/create", { body: payload });
    inventoryErrors = res.inventoryResults?.error ?? null;
    for (const itemRes of res.productResults?.results ?? []) {
      const idx = itemRes.itemMetadata?.originalIndex;
      const src = typeof idx === "number" ? toCreate[idx] : undefined;
      if (!itemRes.itemMetadata?.success || !itemRes.item?.id) {
        createFailures.push({
          slug: src?.slug,
          name: src?.name,
          error: itemRes.itemMetadata?.error?.description ?? itemRes.itemMetadata?.error?.code ?? "unknown",
        });
        continue;
      }
      productBySlug.set(src.slug, {
        id: itemRes.item.id,
        slug: itemRes.item.slug,
        name: itemRes.item.name,
        revision: itemRes.item.revision,
      });
    }
  }

  // 5. Assign products to categories per catalog.json
  const categoryMapping = {};
  for (const c of catalog.categories) {
    const cat = catBySlug.get(c.slug);
    if (!cat?.id) continue;
    const pids = c.products.map((pslug) => productBySlug.get(pslug)?.id).filter(Boolean);
    if (pids.length) categoryMapping[cat.id] = pids;
  }
  await addProductsToCategories(ctx, categoryMapping);

  // 6. Upload all 24 product photos, main: true first, attach to gallery, and link to Color choices
  const flatPhotoSpecs = [];
  for (const p of productPlans) {
    const prod = productBySlug.get(p.slug);
    if (!prod?.id) continue;
    const ordered = [
      ...p.photos.filter((ph) => ph.main),
      ...p.photos.filter((ph) => !ph.main),
    ];
    for (const ph of ordered) {
      flatPhotoSpecs.push({
        productSlug: p.slug,
        productId: prod.id,
        color: ph.color,
        alt: ph.alt,
        spec: {
          path: join(CATALOG_DIR, "products", p.slug, ph.file),
          displayName: `${p.slug}-${basename(ph.file)}`,
        },
      });
    }
  }

  const photoResults = await resolveItemImagesDetailed(
    ctx,
    flatPhotoSpecs.map((x) => x.spec),
  );
  const photoUploadFailures = [];
  const photosByProductId = new Map();
  flatPhotoSpecs.forEach((item, i) => {
    const res = photoResults[i];
    if (!res?.file) {
      photoUploadFailures.push({ slug: item.productSlug, color: item.color, error: res?.error ?? "upload failed" });
      return;
    }
    const list = photosByProductId.get(item.productId) ?? [];
    list.push({ ...item, file: res.file });
    photosByProductId.set(item.productId, list);
  });

  const attachItems = [];
  for (const [productId, list] of photosByProductId.entries()) {
    attachItems.push({
      id: productId,
      images: list.map((ph) => ({
        mediaId: ph.file.id,
        url: ph.file.url,
        altText: ph.alt,
      })),
    });
  }

  const attachRes = attachItems.length
    ? await attachProductImages(ctx, attachItems)
    : { attached: [], failures: [] };

  let choiceImagesLinked = 0;
  const choiceLinkFailures = [];
  for (const [productId, list] of photosByProductId.entries()) {
    try {
      const r = await linkChoiceImages(
        ctx,
        productId,
        list.map((ph) => ({
          optionName: "Color",
          choiceName: ph.color,
          mediaId: ph.file.id,
          url: ph.file.url,
        })),
      );
      choiceImagesLinked += r.linked;
      for (const m of r.missing) {
        choiceLinkFailures.push({ productId, choice: m, error: "not found in gallery" });
      }
    } catch (e) {
      choiceLinkFailures.push({ productId, error: e?.message ?? String(e) });
    }
  }

  // 7. Read-back verification of categories & products
  const finalCats = await queryAllCategories(ctx);
  const kixSlugs = new Set(catalog.categories.map((c) => c.slug));
  const verifiedCats = finalCats
    .filter((c) => kixSlugs.has(c.slug))
    .map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      parentId: c.parentCategory?.id ?? null,
      hasImage: Boolean(c.image?.url),
    }));

  const verifiedProducts = [];
  for (const p of productPlans) {
    const prod = productBySlug.get(p.slug);
    if (!prod?.id) continue;
    const detailRes = await req(
      ctx,
      `/stores/v3/products/${prod.id}?fields=MEDIA_ITEMS_INFO&fields=PRODUCT_CHOICES_MEDIA_REFERENCES&fields=VARIANT_OPTION_CHOICE_NAMES&fields=INFO_SECTION&fields=DIRECT_CATEGORIES_INFO&fields=CURRENCY`,
      { method: "GET" },
    );
    const pr = detailRes.product;
    const colorOpt = (pr?.options ?? []).find((o) => o.name === "Color");
    const linkedChoices = (colorOpt?.choicesSettings?.choices ?? []).filter(
      (c) => (c.media?.items?.length ?? 0) > 0,
    ).length;
    verifiedProducts.push({
      id: pr.id,
      name: pr.name,
      slug: pr.slug,
      currency: pr.currency,
      galleryCount: pr.media?.itemsInfo?.items?.length ?? 0,
      linkedChoices,
      modifiersCount: pr.modifiers?.length ?? 0,
      infoSectionNames: (pr.infoSections ?? []).map((s) => s.uniqueName),
      directCategories: (pr.directCategoriesInfo?.categories ?? []).length,
      variantCount: pr.variantsInfo?.variants?.length ?? 0,
    });
  }

  const summary = {
    categories: {
      created: createdCats.length,
      reused: reusedCats.length,
      verifiedCount: verifiedCats.length,
      catImageFailures,
      items: verifiedCats,
    },
    products: {
      createdCount: toCreate.length - createFailures.length,
      reusedCount: productPlans.length - toCreate.length,
      verifiedCount: verifiedProducts.length,
      createFailures,
      inventoryErrors,
      imagesAttached: attachRes.attached.length,
      attachFailures: attachRes.failures,
      photoUploadFailures,
      choiceImagesLinked,
      choiceLinkFailures,
      items: verifiedProducts,
    },
    preexisting: preexisting.map((p) => ({ id: p.id, name: p.name, slug: p.slug })),
    dashboardProductsUrl: `https://manage.wix.com/dashboard/${ctx.siteId}/wix-stores/products`,
    dashboardCategoriesUrl: `https://manage.wix.com/dashboard/${ctx.siteId}/wix-stores/categories/list`,
  };

  writeFileSync(".seed/seed-result.json", JSON.stringify(summary, null, 2) + "\n");
  console.log(JSON.stringify(summary, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
