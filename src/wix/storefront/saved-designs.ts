import { wixFetch } from "../sdk";

const COLLECTION = "SavedDesigns";

export interface SavedDesign {
  id: string;
  productId: string;
  productSlug: string;
  productName: string;
  designName: string;
  baseColorChoiceId: string;
  baseColorName: string;
  zones: Record<string, string>;
  productImage: string;
  createdDate: string;
  updatedDate: string;
}

export interface SaveDesignInput {
  productId: string;
  productSlug: string;
  productName: string;
  designName: string;
  baseColorChoiceId: string;
  baseColorName: string;
  zones: Record<string, string>;
  productImage?: string;
}

interface RawDataItem {
  id?: string;
  _id?: string;
  _createdDate?: string;
  _updatedDate?: string;
  data?: Record<string, unknown>;
}

function parseZones(raw: unknown): Record<string, string> {
  if (typeof raw !== "string" || !raw.trim()) return {};
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const out: Record<string, string> = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (typeof value === "string" && /^#[0-9a-f]{3,8}$/i.test(value.trim())) {
        out[key] = value.trim();
      }
    }
    return out;
  } catch {
    return {};
  }
}

function toSavedDesign(item: RawDataItem): SavedDesign | null {
  const id = item.id ?? item._id ?? "";
  const d = item.data ?? {};
  const productId = typeof d.productId === "string" ? d.productId : "";
  const productSlug = typeof d.productSlug === "string" ? d.productSlug : "";
  if (!id || !productId || !productSlug) return null;
  const created =
    typeof item._createdDate === "string"
      ? item._createdDate
      : typeof d._createdDate === "string"
        ? d._createdDate
        : "";
  const updated =
    typeof item._updatedDate === "string"
      ? item._updatedDate
      : typeof d._updatedDate === "string"
        ? d._updatedDate
        : created;

  return {
    id,
    productId,
    productSlug,
    productName: typeof d.productName === "string" ? d.productName : "Custom Kix",
    designName: typeof d.designName === "string" && d.designName.trim() ? d.designName.trim() : "Custom Design",
    baseColorChoiceId: typeof d.baseColorChoiceId === "string" ? d.baseColorChoiceId : "",
    baseColorName: typeof d.baseColorName === "string" ? d.baseColorName : "",
    zones: parseZones(d.zonesJson),
    productImage: typeof d.productImage === "string" ? d.productImage : "",
    createdDate: created ? created.slice(0, 10) : "",
    updatedDate: updated ? updated.slice(0, 10) : "",
  };
}

/** Save a new custom shoe design for the currently signed-in member. */
export async function saveDesign(input: SaveDesignInput): Promise<SavedDesign> {
  const res = await wixFetch("/wix-data/v2/items", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      dataCollectionId: COLLECTION,
      dataItem: {
        data: {
          productId: input.productId,
          productSlug: input.productSlug,
          productName: input.productName,
          designName: input.designName.trim() || `${input.productName} Custom`,
          baseColorChoiceId: input.baseColorChoiceId,
          baseColorName: input.baseColorName,
          zonesJson: JSON.stringify(input.zones),
          productImage: input.productImage ?? "",
        },
      },
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Could not save design (${res.status}): ${body.slice(0, 200)}`);
  }

  const json = (await res.json()) as { dataItem?: RawDataItem };
  const mapped = json.dataItem ? toSavedDesign(json.dataItem) : null;
  if (!mapped) {
    throw new Error("Saved design response was incomplete.");
  }
  return mapped;
}

/** Query saved designs owned by `memberId` (optionally filtered to one product). */
export async function listMyDesigns(memberId: string, productId?: string): Promise<SavedDesign[]> {
  if (!memberId) return [];
  const filter: Record<string, unknown> = { _owner: memberId };
  if (productId) filter.productId = productId;

  const res = await wixFetch("/wix-data/v2/items/query", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      dataCollectionId: COLLECTION,
      query: {
        filter,
        sort: [{ fieldName: "_updatedDate", order: "DESC" }],
        paging: { limit: 50 },
      },
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Could not load saved designs (${res.status}): ${body.slice(0, 200)}`);
  }

  const json = (await res.json()) as { dataItems?: RawDataItem[] };
  return (json.dataItems ?? []).map(toSavedDesign).filter((d): d is SavedDesign => d !== null);
}

/** Fetch one saved design by item ID (accessible to its owner). */
export async function getSavedDesign(designId: string): Promise<SavedDesign | null> {
  if (!designId) return null;
  const res = await wixFetch(
    `/wix-data/v2/items/${encodeURIComponent(designId)}?dataCollectionId=${COLLECTION}`,
  );
  if (res.status === 404 || res.status === 403) return null;
  if (!res.ok) {
    throw new Error(`Could not load saved design (${res.status})`);
  }
  const json = (await res.json()) as { dataItem?: RawDataItem };
  return json.dataItem ? toSavedDesign(json.dataItem) : null;
}

/** Delete a saved design owned by the signed-in member. */
export async function deleteSavedDesign(designId: string): Promise<void> {
  if (!designId) return;
  const res = await wixFetch(
    `/wix-data/v2/items/${encodeURIComponent(designId)}?dataCollectionId=${COLLECTION}`,
    { method: "DELETE" },
  );
  if (!res.ok && res.status !== 404) {
    throw new Error(`Could not delete saved design (${res.status})`);
  }
}
