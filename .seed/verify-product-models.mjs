// Verify the ProductModels collection: rows, product links, parts vs GLB nodes, presets vs live colors, model URLs.
import { makeCtx, readAllProducts } from "../node_modules/@wix/agent-skills/skills/wix-headless-templates/storefront/seed/seed-storefront.mjs";

const API = "https://www.wixapis.com";
const COLLECTION = "ProductModels";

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

function glbNodes(buf) {
  if (buf.toString("ascii", 0, 4) !== "glTF") return { error: "bad magic" };
  const version = buf.readUInt32LE(4);
  const jsonLen = buf.readUInt32LE(12);
  const gltf = JSON.parse(buf.toString("utf8", 20, 20 + jsonLen));
  return {
    version,
    nodes: new Set((gltf.nodes ?? []).map((n) => n.name).filter(Boolean)),
    meshes: new Set((gltf.meshes ?? []).map((m) => m.name).filter(Boolean)),
    extensions: gltf.extensionsUsed ?? [],
  };
}

const ctx = makeCtx({ cwd: process.cwd() });
const problems = [];
const check = (ok, msg) => {
  if (!ok) problems.push(msg);
};

// Live products + color choices
const live = await readAllProducts(ctx);
const liveBySlug = new Map();
for (const p of live) {
  const d = await req(ctx, `/stores/v3/products/${p.id}?fields=PRODUCT_CHOICES_MEDIA_REFERENCES&fields=VARIANT_OPTION_CHOICE_NAMES`);
  const color = (d.product.options ?? []).find((o) => o.name === "Color");
  liveBySlug.set(d.product.slug, {
    id: d.product.id,
    name: d.product.name,
    colors: new Map((color?.choicesSettings?.choices ?? []).map((c) => [c.choiceId, c.name])),
  });
}

// Collection
const col = await req(ctx, `/wix-data/v2/collections/${COLLECTION}`);
const permission = col.collection.permissions ?? {};
check(permission.read === "ANYONE", `collection read permission is ${permission.read}, expected ANYONE`);
check(col.collection.fields.filter((f) => !f.key.startsWith("_")).length === 11, "expected 11 custom fields");

const query = await req(ctx, `/wix-data/v2/items/query`, {
  method: "POST",
  body: { dataCollectionId: COLLECTION, query: { paging: { limit: 100 } } },
});
const items = query.dataItems ?? [];
console.log(`items ${items.length} / live products ${live.length}`);
check(items.length === live.length, `item count ${items.length} != live product count ${live.length}`);

const seen = new Set();
for (const item of items) {
  const d = item.data;
  const slug = d.productSlug;
  const product = liveBySlug.get(slug);
  const tag = slug || item.id;
  if (!product) {
    problems.push(`${tag}: no live product with this slug`);
    continue;
  }
  seen.add(slug);
  check(item.id === product.id, `${tag}: row id ${item.id} != live product id ${product.id}`);
  check(d.productId === product.id, `${tag}: productId ${d.productId} != ${product.id}`);
  check(d.productName === product.name, `${tag}: productName mismatch`);

  // Model
  const res = await fetch(d.modelUrl);
  const bytes = new Uint8Array(await res.arrayBuffer());
  check(res.status === 200, `${tag}: model HTTP ${res.status}`);
  check(res.headers.get("content-type") === "model/gltf-binary", `${tag}: content-type ${res.headers.get("content-type")}`);
  check(bytes.byteLength === d.modelBytes, `${tag}: fetched ${bytes.byteLength} bytes != modelBytes ${d.modelBytes}`);
  check(d.modelBytes < 5 * 1024 * 1024, `${tag}: model is ${(d.modelBytes / 1e6).toFixed(2)} MB (5 MB limit)`);
  check(/^https:\/\/static\.wixstatic\.com\/3d\/.+\.glb$/.test(d.modelUrl), `${tag}: modelUrl not a Wix 3D media URL`);
  check(d.modelMediaId && d.modelUrl.includes(d.modelMediaId), `${tag}: modelMediaId not in modelUrl`);

  const glb = glbNodes(Buffer.from(bytes));
  check(!glb.error, `${tag}: GLB ${glb.error ?? ""}`);
  check(glb.version === 2, `${tag}: glTF version ${glb.version}`);
  check(d.rotateY === -135 || d.rotateY === 0 || d.rotateY === 180, `${tag}: unexpected rotateY ${d.rotateY}`);
  check(Array.isArray(d.zones) && d.zones.length >= 2, `${tag}: zones missing`);
  check(Array.isArray(d.parts) && d.parts.length > 0, `${tag}: parts missing`);
  for (const part of d.parts ?? []) {
    check(glb.nodes.has(part.node) || glb.meshes.has(part.node), `${tag}: part node ${part.node} not in GLB`);
    check(d.zones.includes(part.zone), `${tag}: part ${part.node} zone ${part.zone} not in zones`);
    check(Boolean(part.label), `${tag}: part ${part.node} has no label`);
  }
  check(Array.isArray(d.presets) && d.presets.length === product.colors.size, `${tag}: ${d.presets?.length} presets vs ${product.colors.size} colors`);
  const presetIds = new Set();
  for (const preset of d.presets ?? []) {
    check(product.colors.has(preset.choiceId), `${tag}: preset choiceId ${preset.choiceId} is not a live color choice`);
    presetIds.add(preset.choiceId);
    check(product.colors.get(preset.choiceId) === preset.color, `${tag}: preset color "${preset.color}" != live "${product.colors.get(preset.choiceId)}"`);
    const zoneKeys = Object.keys(preset.zones ?? {});
    check(zoneKeys.length > 0, `${tag}: preset ${preset.color} has no zone colors`);
    for (const key of zoneKeys) {
      check(d.zones.includes(key), `${tag}: preset zone ${key} not in zones`);
      check(/^#[0-9A-F]{6}$/.test(preset.zones[key]), `${tag}: preset zone ${key} color ${preset.zones[key]} is not #RRGGBB`);
    }
  }
  check(presetIds.size === product.colors.size, `${tag}: presets do not cover every color`);
  console.log(
    `${tag.padEnd(24)} ${(d.modelBytes / 1e6).toFixed(2)}MB  parts ${d.parts.length}  presets ${d.presets.length}  rotate ${d.rotateY}  OK`,
  );
}
for (const slug of liveBySlug.keys()) check(seen.has(slug), `missing row for ${slug}`);

if (problems.length) {
  console.log("\nPROBLEMS");
  for (const p of problems) console.log(" -", p);
  process.exitCode = 1;
} else {
  console.log("\nALL CHECKS PASSED");
}
