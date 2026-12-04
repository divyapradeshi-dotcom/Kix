import type { APIRoute } from "astro";
import { orders } from "@wix/ecom";
import { auth } from "@wix/essentials";
import { members } from "@wix/members";
import { MEMBER_FIELDSETS, memberId, type Raw } from "../../../wix/members/members-core";
import { formatMoney } from "../../../wix/storefront/cart-core";

export const prerender = false;

export interface MemberOrderLine {
  id: string;
  productName: string;
  quantity: number;
  totalPrice: string;
  details: string[];
  designCode: string | null;
}

export interface MemberOrderSummary {
  id: string;
  number: string;
  createdDate: string;
  status: string;
  paymentStatus: string;
  fulfillmentStatus: string;
  total: string;
  lines: MemberOrderLine[];
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

function translated(val: unknown): string {
  if (typeof val === "string") return val;
  if (val && typeof val === "object") {
    const obj = val as Record<string, unknown>;
    if (typeof obj.translated === "string" && obj.translated) return obj.translated;
    if (typeof obj.original === "string" && obj.original) return obj.original;
  }
  return "";
}

function mapOrder(raw: Raw): MemberOrderSummary {
  const currency = typeof raw?.currency === "string" ? raw.currency : "USD";
  const ps = (raw?.priceSummary ?? {}) as Raw;
  const totalFormatted =
    typeof ps?.total?.formattedAmount === "string" && ps.total.formattedAmount
      ? ps.total.formattedAmount
      : formatMoney(ps?.total, currency);

  const lines: MemberOrderLine[] = ((raw?.lineItems ?? []) as Raw[]).map((item, idx) => {
    const details: string[] = [];
    let designCode: string | null = null;
    for (const d of (item?.descriptionLines ?? []) as Raw[]) {
      const label = translated(d?.name);
      const value = translated(d?.plainText) || translated(d?.colorInfo);
      if (/^design\s*code$/i.test(label.trim()) && value.trim()) {
        designCode = value.trim();
        continue;
      }
      const line = label && value ? `${label}: ${value}` : value || label;
      if (line) details.push(line);
    }

    const lineTotal =
      typeof item?.totalPriceAfterTax?.formattedAmount === "string" && item.totalPriceAfterTax.formattedAmount
        ? item.totalPriceAfterTax.formattedAmount
        : typeof item?.price?.formattedAmount === "string" && item.price.formattedAmount
          ? item.price.formattedAmount
          : formatMoney(item?.totalPriceAfterTax ?? item?.price, currency);

    return {
      id: String(item?._id ?? item?.id ?? idx),
      productName: translated(item?.productName) || "Kix Sneaker",
      quantity: typeof item?.quantity === "number" ? item.quantity : 1,
      totalPrice: lineTotal,
      details,
      designCode,
    };
  });

  return {
    id: String(raw?._id ?? raw?.id ?? ""),
    number: String(raw?.number ?? ""),
    createdDate: String(raw?._createdDate ?? ""),
    status: String(raw?.status ?? ""),
    paymentStatus: String(raw?.paymentStatus ?? ""),
    fulfillmentStatus: String(raw?.fulfillmentStatus ?? ""),
    total: totalFormatted,
    lines,
  };
}

export const GET: APIRoute = async () => {
  let currentRaw: Raw | undefined;
  try {
    const currentRes = await members.getCurrentMember({ fieldsets: [...MEMBER_FIELDSETS] as any });
    currentRaw = currentRes.member as Raw | undefined;
  } catch {
    return json({ error: "Sign in to view your orders." }, 401);
  }

  const id = memberId(currentRaw);
  const contactId = typeof currentRaw?.contactId === "string" ? currentRaw.contactId : "";
  if (!id) {
    return json({ error: "Sign in to view your orders." }, 401);
  }

  const filter: Record<string, unknown> = contactId
    ? {
        $or: [
          { "buyerInfo.memberId": { $eq: id } },
          { "buyerInfo.contactId": { $eq: contactId } },
        ],
      }
    : { "buyerInfo.memberId": { $eq: id } };

  try {
    const elevatedSearch = auth.elevate(orders.searchOrders);
    const res = await elevatedSearch({
      filter,
      sort: [{ fieldName: "_createdDate", order: "DESC" }],
      cursorPaging: { limit: 20 },
    });

    const mapped = ((res?.orders ?? []) as Raw[])
      .map(mapOrder)
      .filter((order) => Boolean(order.id));

    return json({ orders: mapped });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not load your orders.";
    return json({ error: message }, 502);
  }
};
