import { orders } from '@wix/ecom';

interface RawDescriptionLine {
  name?: { original?: string; translated?: string } | string;
  plainText?: { original?: string; translated?: string } | string;
}

function textOf(val: unknown): string {
  if (typeof val === 'string') return val;
  if (val && typeof val === 'object') {
    const obj = val as Record<string, unknown>;
    if (typeof obj.translated === 'string' && obj.translated) return obj.translated;
    if (typeof obj.original === 'string' && obj.original) return obj.original;
  }
  return '';
}

function isPlaceholder(value: string): boolean {
  const trimmed = value.trim();
  return !trimmed || (trimmed.startsWith('<') && trimmed.endsWith('>'));
}

export default orders.onOrderApproved(async (event) => {
  try {
    const order = event.data?.order;
    if (!order) {
      console.warn('[order-paid-posthog] Missing order payload on onOrderApproved');
      return;
    }

    if (order.paymentStatus && order.paymentStatus !== 'PAID') {
      console.log(
        `[order-paid-posthog] Skipping order ${order._id ?? ''} with paymentStatus=${order.paymentStatus}`,
      );
      return;
    }

    const env =
      (globalThis as unknown as { process?: { env?: Record<string, string | undefined> } }).process
        ?.env ?? {};

    const apiKey = (env.POSTHOG_API_KEY || env.PUBLIC_POSTHOG_KEY || '').trim();
    if (isPlaceholder(apiKey)) {
      console.warn('[order-paid-posthog] PostHog API key is not configured in environment');
      return;
    }

    const host = (
      env.POSTHOG_HOST ||
      env.PUBLIC_POSTHOG_HOST ||
      'https://us.i.posthog.com'
    )
      .trim()
      .replace(/\/+$/, '');

    const orderId = order._id || event.metadata?.entityId || '';
    const orderNumber = order.number || '';
    const currency = order.currency || 'USD';
    const rawAmount = order.priceSummary?.total?.amount;
    const revenue = rawAmount != null && Number.isFinite(Number(rawAmount)) ? Number(rawAmount) : 0;

    const lineItems = order.lineItems ?? [];
    const itemCount = lineItems.reduce((sum, item) => sum + (item.quantity ?? 1), 0);
    const designCodes: string[] = [];

    for (const item of lineItems) {
      for (const line of (item.descriptionLines ?? []) as RawDescriptionLine[]) {
        const label = textOf(line.name).trim();
        const value = textOf(line.plainText).trim();
        if (/^design\s*code$/i.test(label) && value) {
          designCodes.push(value);
        }
      }
    }

    const distinctId =
      order.buyerInfo?.memberId || (orderId ? `order_${orderId}` : 'anonymous_order');

    const res = await fetch(`${host}/capture/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        api_key: apiKey,
        event: 'order_completed',
        distinct_id: distinctId,
        properties: {
          order_id: orderId,
          order_number: orderNumber,
          revenue,
          currency,
          item_count: itemCount,
          has_custom_design: designCodes.length > 0,
          design_codes: designCodes,
          $lib: 'wix-backend-event',
        },
        timestamp: event.metadata?.eventTime || new Date().toISOString(),
      }),
    });

    if (!res.ok) {
      const body = await res.text().catch(() => '');
      console.error(
        `[order-paid-posthog] PostHog capture failed (${res.status}): ${body.slice(0, 300)}`,
      );
      return;
    }

    console.log(
      `[order-paid-posthog] Tracked order_completed for order=${orderId} revenue=${revenue} ${currency}`,
    );
  } catch (err) {
    console.error('[order-paid-posthog] Failed to process order approved event', err);
  }
});
