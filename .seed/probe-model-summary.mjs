// Read-only: compact model summary for all catalog products, written to JSON.
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const base = ".seed/kix-assets/kix-catalog/products";
const rows = [];
for (const slug of readdirSync(base)) {
  const dir = join(base, slug);
  const p = JSON.parse(readFileSync(join(dir, "product.json"), "utf8"));
  const buf = readFileSync(join(dir, "model.glb"));
  const jsonLen = buf.readUInt32LE(12);
  const gltf = JSON.parse(buf.toString("utf8", 20, 20 + jsonLen));
  const nodeNames = new Set((gltf.nodes ?? []).map((n) => n.name).filter(Boolean));
  const meshNames = new Set((gltf.meshes ?? []).map((m) => m.name).filter(Boolean));
  const partsMissing = p.model.parts.filter((x) => !nodeNames.has(x.mesh) && !meshNames.has(x.mesh)).map((x) => x.mesh);
  const presetNames = p.model.colorPresets.map((x) => x.color);
  const colorNames = p.options.colors.map((c) => c.name);
  rows.push({
    slug,
    name: p.name,
    bytes: buf.length,
    zones: p.model.zones,
    rotateY: p.model.rotateYDegrees,
    madeFromColor: p.model.madeFromColor,
    parts: p.model.parts,
    presets: p.model.colorPresets,
    partsMissing,
    presetNames,
    colorNames,
    presetsMatchColors: JSON.stringify(presetNames) === JSON.stringify(colorNames),
  });
}
writeFileSync(".seed/model-seed-catalog-models.json", JSON.stringify(rows, null, 2));
console.log("models", rows.length);
for (const r of rows) {
  console.log(
    r.slug.padEnd(24),
    `${(r.bytes / 1e6).toFixed(2)}MB`,
    "parts", r.parts.length,
    "zones", r.zones.join(","),
    "rotate", r.rotateY,
    "missing", r.partsMissing.length,
    "presets", r.presets.length,
    "matchColors", r.presetsMatchColors,
  );
}
