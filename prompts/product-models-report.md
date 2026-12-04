# Kix 3D Product Models — Wix Media & CMS Report

Summary of the 3D `.glb` model uploads to Wix Media and the `ProductModels` CMS collection for the 12 Kix catalog products.

## Status Overview

- **Wix Media Uploads:** Complete (12 / 12 `.glb` models uploaded and `READY`, all under the 5 MB limit)
- **CMS Collection (`ProductModels`):** Complete (12 / 12 items seeded, `ANYONE` read permission, 11 custom fields)
- **Automated Verification (`verify-product-models.mjs`):** `ALL CHECKS PASSED` (`items 12 / live products 12`)
- **Browser Render Check (`model-check.html`):** Pending — blocked because Chrome remote debugging (`DevToolsActivePort`) was not active

---

## `ProductModels` CMS Collection Schema

- **Collection ID:** `ProductModels`
- **Display Name:** `Product Models`
- **Display Field:** `productName`
- **Row ID:** Matches each live Wix Stores `productId`
- **Read Permission:** `ANYONE`

| Field Key | Display Name | Type | Notes |
|---|---|---|---|
| `productId` | Product ID | `TEXT` | Required; live Wix Stores product ID |
| `productName` | Product Name | `TEXT` | Product display name |
| `productSlug` | Product Slug | `TEXT` | URL slug |
| `modelUrl` | Model URL | `TEXT` | Required; `https://static.wixstatic.com/3d/<mediaId>` |
| `modelMediaId` | Model Media ID | `TEXT` | Wix Media file ID |
| `modelBytes` | Model Size (bytes) | `NUMBER` | Exact `.glb` byte size |
| `rotateY` | Rotate Y (degrees) | `NUMBER` | Default Y rotation (`-135`, `0`, or `180`) |
| `madeFromColor` | Model Made From Color | `TEXT` | Original Tripo Studio colorway |
| `zones` | Recolorable Zones | `ARRAY_STRING` | Subset of `upper`, `sole`, `laces`, `accent` |
| `parts` | Parts | `ARRAY<OBJECT>` | `{ node, zone, label }` per mesh |
| `presets` | Color Presets | `ARRAY<OBJECT>` | `{ choiceId, color, zones: { upper, sole, laces, accent } }` |

---

## Uploaded Models & Verification Results

All 12 models were verified via `node .seed/verify-product-models.mjs`:
- Each `modelUrl` returned HTTP `200` with `Content-Type: model/gltf-binary`
- Every downloaded `.glb` matched `modelBytes` and parsed as glTF v2
- Every `parts[].node` matched a node or mesh inside the live `.glb`
- Every `presets[].choiceId` and `presets[].color` matched the live Wix Stores product's `Color` option choices

| Slug | Product ID | Size | Parts | Presets | `rotateY` | Wix Media URL |
|---|---|---|---|---|---|---|
| `kix-circuit-trainer` | `74e558bf-e0b5-4b24-b901-7e1ce8e28545` | 1.86 MB (`1858404` B) | 9 | 2 | `180` | `https://static.wixstatic.com/3d/8d8128_be2dd4784b564b25bde323c80a59a076.glb` |
| `kix-court-1-retro` | `342a9f52-7062-4fe5-956f-bf4c141772de` | 2.28 MB (`2278568` B) | 6 | 2 | `-135` | `https://static.wixstatic.com/3d/8d8128_13c287c39b38433fa12ada7ac58e03b1.glb` |
| `kix-drill-tr` | `e426c99e-19a0-4995-a728-1987cd26e501` | 3.59 MB (`3589180` B) | 4 | 2 | `0` | `https://static.wixstatic.com/3d/8d8128_190340d1092045d99ef9061c8163687e.glb` |
| `kix-meridian-premium` | `2b9fc1b7-d052-459e-8287-581345cbb41f` | 2.34 MB (`2339376` B) | 7 | 2 | `180` | `https://static.wixstatic.com/3d/8d8128_21ea170b230a4d359f8dc4a31fcc2950.glb` |
| `kix-mini-court` | `07115d59-820a-492f-b4d1-58e9f898962e` | 1.98 MB (`1982148` B) | 4 | 2 | `-135` | `https://static.wixstatic.com/3d/8d8128_4429bb854bca4eef9fc7dc81d05c874c.glb` |
| `kix-nightshift-high` | `8766b97a-04f4-4eb7-b45f-bf5955e9df58` | 1.99 MB (`1991904` B) | 5 | 2 | `180` | `https://static.wixstatic.com/3d/8d8128_fadb3b9f9a494c03b46ec3e54fbda0ee.glb` |
| `kix-orbit-high` | `42378910-b03e-4cd1-a433-79c3a595ad74` | 2.04 MB (`2036872` B) | 6 | 2 | `180` | `https://static.wixstatic.com/3d/8d8128_a0eb8a21d5cb432a9ea8f988282c6e18.glb` |
| `kix-pacer-2` | `f794e9b9-817a-4b89-a4e9-41f79c50a2e1` | 4.75 MB (`4752176` B) | 5 | 2 | `0` | `https://static.wixstatic.com/3d/8d8128_a17238ed55ec43fd8f77274d868ad031.glb` |
| `kix-sandlot-suede` | `5d83e78e-8540-4b48-82ae-92bfdc480034` | 2.32 MB (`2319644` B) | 6 | 2 | `0` | `https://static.wixstatic.com/3d/8d8128_724df6f26e5c46f2a8b2de86fa040497.glb` |
| `kix-strap-high-lx` | `26a1a5c9-5b88-41c2-967e-9daa9e4fc78b` | 2.01 MB (`2011700` B) | 6 | 2 | `0` | `https://static.wixstatic.com/3d/8d8128_72a3e5992e0744ce8ed8d63c6bd06a4d.glb` |
| `kix-summit-high` | `f357caee-da5d-4118-b7dc-8b19383af5b8` | 3.13 MB (`3133948` B) | 8 | 2 | `180` | `https://static.wixstatic.com/3d/8d8128_5c1f601ee5974459b80f4d5e4ddd829b.glb` |
| `kix-tempo-run` | `d552ec69-ee99-4fea-bbbb-a7028952c8a3` | 2.03 MB (`2025980` B) | 3 | 2 | `0` | `https://static.wixstatic.com/3d/8d8128_03697c64435247afa2d6e726c81efed9.glb` |

---

## Remaining Step: Browser Verification

`kix/model-check.html` is set up to load the first model (`kix-circuit-trainer`: `https://static.wixstatic.com/3d/8d8128_be2dd4784b564b25bde323c80a59a076.glb`) using Three.js (`GLTFLoader` + `MeshoptDecoder` + `OrbitControls`).

To run the browser check:
1. Open Google Chrome and enable remote debugging at `chrome://inspect/#remote-debugging`.
2. Re-run the browser verification on `kix/model-check.html`.

---

## Related Files

- Seeding script: `.seed/seed-product-models.mjs`
- Verification script: `.seed/verify-product-models.mjs`
- Upload manifest: `.seed/product-models-manifest.json`
- Browser check page: `model-check.html`
- Catalog README: `.seed/kix-assets/kix-catalog/README.md`
