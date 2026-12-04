// Probe which mimeType Wix Media accepts for .glb upload URLs.
import { makeCtx } from "../node_modules/@wix/agent-skills/skills/wix-headless-templates/storefront/seed/seed-storefront.mjs";

const API = "https://www.wixapis.com";

async function tryReq(ctx, label, body) {
  const res = await fetch(API + "/site-media/v1/files/generate-upload-url", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${ctx.token}`,
      "wix-site-id": ctx.siteId,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { json = null; }
  console.log(label, res.status, json ? JSON.stringify(json).slice(0, 300) : text.slice(0, 160).replace(/\s+/g, " "));
}

const ctx = makeCtx({ cwd: process.cwd() });
await tryReq(ctx, "gltf-binary", { mimeType: "model/gltf-binary", fileName: "probe.glb" });
await tryReq(ctx, "gltf-binary+size", { mimeType: "model/gltf-binary", fileName: "probe.glb", sizeInBytes: "1858404" });
await tryReq(ctx, "octet-stream", { mimeType: "application/octet-stream", fileName: "probe.glb" });
await tryReq(ctx, "x-3d-model", { mimeType: "application/x-3d-model", fileName: "probe.glb" });
await tryReq(ctx, "gltf+json", { mimeType: "model/gltf+json", fileName: "probe.glb" });
await tryReq(ctx, "octet+glb-ext-json", { mimeType: "application/octet-stream", fileName: "probe.bin" });
await tryReq(ctx, "gltf-binary-no-name", { mimeType: "model/gltf-binary" });
