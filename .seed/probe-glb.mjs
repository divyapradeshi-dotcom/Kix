// Read-only GLB summary for the 12 catalog models.
import { readFileSync } from "node:fs";
import { join } from "node:path";

const base = ".seed/kix-assets/kix-catalog/products";
const slugs = [
  "kix-circuit-trainer",
  "kix-court-1-retro",
  "kix-drill-tr",
  "kix-meridian-premium",
  "kix-mini-court",
  "kix-nightshift-high",
  "kix-orbit-high",
  "kix-pacer-2",
  "kix-sandlot-suede",
  "kix-strap-high-lx",
  "kix-summit-high",
  "kix-tempo-run",
];

for (const slug of slugs) {
  const dir = join(base, slug);
  const p = JSON.parse(readFileSync(join(dir, "product.json"), "utf8"));
  const buf = readFileSync(join(dir, "model.glb"));
  const magic = buf.toString("ascii", 0, 4);
  const version = buf.readUInt32LE(4);
  const jsonLen = buf.readUInt32LE(12);
  const gltf = JSON.parse(buf.toString("utf8", 20, 20 + jsonLen));
  const nodeNames = (gltf.nodes ?? []).map((n) => n.name).filter(Boolean);
  const meshNames = (gltf.meshes ?? []).map((m) => m.name).filter(Boolean);
  const parts = p.model.parts.map((x) => x.mesh);
  const missing = parts.filter((x) => !nodeNames.includes(x) && !meshNames.includes(x));
  const extra = nodeNames.filter((n) => !parts.includes(n));
  console.log(
    JSON.stringify({
      slug,
      bytes: buf.length,
      declaredBytes: p.model.bytes,
      magic,
      version,
      generator: gltf.asset?.generator,
      extensionsUsed: gltf.extensionsUsed ?? [],
      nodes: nodeNames,
      meshes: meshNames,
      materials: (gltf.materials ?? []).map((m) => m.name),
      images: (gltf.images ?? []).length,
      animations: (gltf.animations ?? []).length,
      partsMissing: missing,
      extraNodes: extra,
      rotateY: p.model.rotateYDegrees,
      zones: p.model.zones,
      presets: p.model.colorPresets.map((x) => x.color),
    }),
  );
}
