import { wixFetch } from "../sdk";

export interface ProductModelPart {
  node: string;
  zone: string;
  label?: string;
}

export interface ProductModelPreset {
  choiceId: string;
  color: string;
  zones: Record<string, string>;
}

export interface ProductModelData {
  productId: string;
  productName: string;
  productSlug: string;
  modelUrl: string;
  modelMediaId?: string;
  modelBytes?: number;
  rotateY: number;
  madeFromColor: string;
  zones: string[];
  parts: ProductModelPart[];
  presets: ProductModelPreset[];
}

const COLLECTION = "ProductModels";

/**
 * Fetch the ProductModels CMS item for a product by its live Wix Stores productId.
 * Returns null if the product has no 3D model or if the read fails.
 */
export async function fetchProductModel(productId: string): Promise<ProductModelData | null> {
  if (!productId) return null;
  try {
    const res = await wixFetch(
      `/wix-data/v2/items/${encodeURIComponent(productId)}?dataCollectionId=${COLLECTION}`,
    );
    if (res.status === 404) return null;
    if (!res.ok) {
      console.warn("[product-model] fetch failed:", productId, res.status);
      return null;
    }
    const json = (await res.json()) as {
      dataItem?: { id?: string; data?: Partial<ProductModelData> };
    };
    const data = json?.dataItem?.data;
    if (!data || typeof data.modelUrl !== "string" || !data.modelUrl) {
      return null;
    }
    return {
      productId: typeof data.productId === "string" ? data.productId : productId,
      productName: typeof data.productName === "string" ? data.productName : "",
      productSlug: typeof data.productSlug === "string" ? data.productSlug : "",
      modelUrl: data.modelUrl,
      modelMediaId: typeof data.modelMediaId === "string" ? data.modelMediaId : undefined,
      modelBytes: typeof data.modelBytes === "number" ? data.modelBytes : undefined,
      rotateY: typeof data.rotateY === "number" ? data.rotateY : 0,
      madeFromColor: typeof data.madeFromColor === "string" ? data.madeFromColor : "",
      zones: Array.isArray(data.zones) ? data.zones : [],
      parts: Array.isArray(data.parts) ? data.parts : [],
      presets: Array.isArray(data.presets) ? data.presets : [],
    };
  } catch (err) {
    console.warn("[product-model] read error:", productId, err);
    return null;
  }
}
