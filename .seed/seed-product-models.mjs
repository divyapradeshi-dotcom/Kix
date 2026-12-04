// Seed the ProductModels CMS collection + upload the 12 catalog GLB models to Wix Media.
// Follows .seed/kix-assets/kix-catalog/README.md, plus rotateY/zone labels the viewer needs.
// Run from kix/ root:
//   node .seed/seed-product-models.mjs --only kix-circuit-trainer   # first model
//   node .seed/seed-product-models.mjs                              # all 12 (idempotent)
//
// Row id = the live Stores product id. Media files are reused via the manifest.
import { readFileSync, writeFileSync, existsSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { makeCtx, readAllProducts } from "../node_modules/@wix/agent-skills/skills/wix-headless-templates/storefront/seed/seed-storefront.mjs";

const API = "https://www.wixapis.com";
const CATALOG_DIR = resolve(".seed/kix-assets/kix-catalog/products");
const MANIFEST = resolve(".seed/product-models-manifest.json");
const COLLECTION = "ProductModels";
const MIME = "model/gltf-binary";

const argv = process.argv.slice(2);
const onlyIdx = argv.indexOf("--only");
const only = onlyIdx >= 0 ? argv[onlyIdx + 1] : null;

function log(...args) {
  console.log(...args);
}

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
  { key: "productName", displayName: "Product Name", type: "TEXT" },
  { key: "productSlug", displayName: "Product Slug", type: "TEXT" },
  { key: "modelUrl", displayName: "Model URL", type: "TEXT", required: true },
  { key: "modelMediaId", displayName: "Model Media ID", type: "TEXT" },
  { key: "modelBytes", displayName: "Model Size (bytes)", type: "NUMBER" },
  { key: "rotateY", displayName: "Rotate Y (degrees)", type: "NUMBER" },
  { key: "madeFromColor", displayName: "Model Made From Color", type: "TEXT" },
  { key: "zones", displayName: "Recolorable Zones", type: "ARRAY_STRING" },
  {
    key: "parts",
    displayName: "Parts",
    type: "ARRAY",
    typeMetadata: {
      array: {
        elementType: "OBJECT",
        typeMetadata: {
          object: {
            fields: [
              { key: "node", displayName: "Node", type: "TEXT" },
              { key: "zone", displayName: "Zone", type: "TEXT" },
              { key: "label", displayName: "Label", type: "TEXT" },
            ],
          },
        },
      },
    },
  },
  {
    key: "presets",
    displayName: "Color Presets",
    type: "ARRAY",
    typeMetadata: {
      array: {
        elementType: "OBJECT",
        typeMetadata: {
          object: {
            fields: [
              { key: "choiceId", displayName: "Color Choice ID", type: "TEXT" },
              { key: "color", displayName: "Color Name", type: "TEXT" },
              {
                key: "zones",
                displayName: "Zone Colors",
                type: "OBJECT",
                typeMetadata: {
                  object: {
                    fields: [
                      { key: "upper", displayName: "Upper", type: "TEXT" },
                      { key: "sole", displayName: "Sole", type: "TEXT" },
                      { key: "laces", displayName: "Laces", type: "TEXT" },
                      { key: "accent", displayName: "Accent", type: "TEXT" },
                    ],
                  },
                },
              },
            ],
          },
        },
      },
    },
  },
];

async function ensureCollection(ctx) {
  try {
    const existing = await req(ctx, `/wix-data/v2/collections/${encodeURIComponent(COLLECTION)}`);
    const have = new Set((existing.collection?.fields ?? []).map((f) => f.key));
    const missing = COLLECTION_FIELDS.filter((f) => !have.has(f.key));
    for (const field of missing) {
      await req(ctx, "/wix-data/v2/collections/create-field", {
        method: "POST",
        body: { dataCollectionId: COLLECTION, field },
      });
      log(`collection: added field ${field.key}`);
    }
    log(`collection: ${COLLECTION} already exists (${have.size} fields, added ${missing.length})`);
    return;
  } catch (e) {
    if (e.status !== 404 && !/not found/i.test(String(e.message))) throw e;
  }
  await req(ctx, "/wix-data/v2/collections", {
    method: "POST",
    body: {
      collection: {
        id: COLLECTION,
        displayName: "Product Models",
        displayField: "productName",
        fields: COLLECTION_FIELDS,
        permissions: { insert: "ADMIN", update: "ADMIN", remove: "ADMIN", read: "ANYONE" },
      },
    },
  });
  log(`collection: created ${COLLECTION} with ${COLLECTION_FIELDS.length} fields`);
}

function loadManifest() {
  if (!existsSync(MANIFEST)) return {};
  try {
    return JSON.parse(readFileSync(MANIFEST, "utf8"));
  } catch {
    return {};
  }
}

function saveManifest(m) {
  writeFileSync(MANIFEST, JSON.stringify(m, null, 2) + "\n");
}

async function waitForFile(ctx, fileId, { tries = 30, waitMs = 2000 } = {}) {
  for (let i = 0; i < tries; i++) {
    const r = await req(ctx, `/site-media/v1/files/get-file-by-id?fileId=${encodeURIComponent(fileId)}`);
    const f = r.file ?? r;
    if (f.operationStatus === "READY") return f;
    if (f.operationStatus === "FAILED") throw new Error(`media file ${fileId} failed processing`);
    await new Promise((r2) => setTimeout(r2, waitMs));
  }
  throw new Error(`media file ${fileId} not READY after ${tries} checks`);
}

async function uploadModel(ctx, slug, path, bytes) {
  const fileName = `${slug}-model.glb`;
  const { uploadUrl } = await req(ctx, "/site-media/v1/files/generate-upload-url", {
    method: "POST",
    body: { mimeType: MIME, fileName, sizeInBytes: String(bytes.length) },
  });
  const res = await fetch(uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": MIME },
    body: bytes,
    signal: AbortSignal.timeout(120_000),
  });
  const json = await res.json().catch(() => ({}));
  const f = json.file ?? json;
  if (!res.ok || !f?.id) throw new Error(`upload ${slug} failed (${res.status}): ${JSON.stringify(json).slice(0, 400)}`);
  const ready = await waitForFile(ctx, f.id);
  return { mediaId: ready.id, url: ready.url, sizeInBytes: Number(ready.sizeInBytes ?? bytes.length), operationStatus: ready.operationStatus };
}

function buildItem({ slug, product, p, media }) {
  const colorsBySlug = new Map(product.colors.map((c) => [c.name, c]));
  const presets = p.model.colorPresets.map((preset) => {
    const choice = colorsBySlug.get(preset.color);
    if (!choice) throw new Error(`${slug}: no live color choice named "${preset.color}"`);
    return { choiceId: choice.choiceId, color: preset.color, zones: preset.zones };
  });
  return {
    productId: product.id,
    productName: product.name,
    productSlug: product.slug,
    modelUrl: media.url,
    modelMediaId: media.mediaId,
    modelBytes: media.sizeInBytes,
    rotateY: p.model.rotateYDegrees,
    madeFromColor: p.model.madeFromColor,
    zones: p.model.zones,
    parts: p.model.parts.map((part) => ({ node: part.mesh, zone: part.zone, label: part.label })),
    presets,
  };
}

async function itemExists(ctx, id) {
  try {
    const r = await req(ctx, `/wix-data/v2/items/${encodeURIComponent(id)}?dataCollectionId=${encodeURIComponent(COLLECTION)}`);
    return r.dataItem ?? null;
  } catch (e) {
    if (e.status === 404) return null;
    throw e;
  }
}

async function upsertItem(ctx, id, data) {
  const existing = await itemExists(ctx, id);
  if (existing) {
    await req(ctx, `/wix-data/v2/items/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: {
        dataCollectionId: COLLECTION,
        patch: {
          dataItemId: id,
          fieldModifications: Object.entries(data).map(([fieldPath, value]) => ({
            fieldPath,
            action: "SET_FIELD",
            setFieldOptions: { value },
          })),
        },
      },
    });
    return "updated";
  }
  await req(ctx, "/wix-data/v2/items", {
    method: "POST",
    body: { dataCollectionId: COLLECTION, dataItem: { id, data } },
  });
  return "inserted";
}

async function main() {
  const ctx = makeCtx({ cwd: process.cwd() });
  log("site", ctx.siteId);

  await ensureCollection(ctx);

  const live = await readAllProducts(ctx);
  const liveBySlug = new Map(live.map((p) => [p.slug, p]));
  const details = new Map();
  for (const p of live) {
    const d = await req(
      ctx,
      `/stores/v3/products/${p.id}?fields=PRODUCT_CHOICES_MEDIA_REFERENCES&fields=VARIANT_OPTION_CHOICE_NAMES`,
    );
    const color = (d.product.options ?? []).find((o) => o.name === "Color");
    details.set(p.slug, {
      id: d.product.id,
      name: d.product.name,
      slug: d.product.slug,
      colors: (color?.choicesSettings?.choices ?? []).map((c) => ({ choiceId: c.choiceId, name: c.name, hex: c.colorCode })),
    });
  }

  const manifest = loadManifest();
  const slugs = readdirSync(CATALOG_DIR).sort();
  const targets = only ? slugs.filter((s) => s === only) : slugs;
  if (!targets.length) throw new Error(`no catalog product matches --only ${only}`);

  for (const slug of targets) {
    const dir = join(CATALOG_DIR, slug);
    const p = JSON.parse(readFileSync(join(dir, "product.json"), "utf8"));
    const product = details.get(slug);
    if (!product) throw new Error(`${slug}: live store has no product with this slug`);

    const glbPath = join(dir, "model.glb");
    const bytes = readFileSync(glbPath);
    let media = manifest[slug];
    if (media?.mediaId) {
      try {
        const f = await req(ctx, `/site-media/v1/files/get-file-by-id?fileId=${encodeURIComponent(media.mediaId)}`);
        const file = f.file ?? f;
        if (file.operationStatus !== "READY") throw new Error("not ready");
        media = { mediaId: file.id, url: file.url, sizeInBytes: Number(file.sizeInBytes ?? bytes.length) };
        log(`${slug}: reuse media ${media.mediaId} (${(bytes.length / 1e6).toFixed(2)} MB)`);
      } catch {
        media = null;
      }
    }
    if (!media) {
      media = await uploadModel(ctx, slug, glbPath, bytes);
      log(`${slug}: uploaded ${media.mediaId} (${(media.sizeInBytes / 1e6).toFixed(2)} MB) ${media.url}`);
    }
    manifest[slug] = { ...media, productId: product.id, uploadedAt: new Date().toISOString() };
    saveManifest(manifest);

    const data = buildItem({ slug, product, p, media });
    const action = await upsertItem(ctx, product.id, data);
    log(`${slug}: item ${action} ${product.id} (parts ${data.parts.length}, presets ${data.presets.length})`);
  }
  log("done");
}

main().catch((e) => {
  console.error("FAILED:", e.message);
  process.exitCode = 1;
});
