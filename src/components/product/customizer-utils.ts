/** Shared helpers for the 3D shoe customizer and proportional swatch circles. */

export const CUSTOM_PALETTE = [
  { name: 'Obsidian Black', hex: '#111111' },
  { name: 'Cloud White', hex: '#F5F5F4' },
  { name: 'Kix Red', hex: '#E10600' },
  { name: 'Cobalt Blue', hex: '#2563EB' },
  { name: 'Forest Green', hex: '#2F6B3A' },
  { name: 'Solar Gold', hex: '#F6A21A' },
  { name: 'Sandstone', hex: '#D6C6B8' },
  { name: 'Slate Grey', hex: '#6B7280' },
  { name: 'Espresso', hex: '#5C4033' },
  { name: 'Electric Violet', hex: '#7C3AED' },
] as const;

export function formatZoneLabel(zone: string): string {
  if (!zone) return 'Part';
  return zone
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function normalizeHex(hex: string | undefined, fallback = '#111111'): string {
  if (!hex) return fallback;
  const trimmed = hex.trim();
  if (/^#[0-9a-f]{6}$/i.test(trimmed)) return trimmed.toUpperCase();
  if (/^#[0-9a-f]{3}$/i.test(trimmed)) {
    const [, r, g, b] = trimmed;
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return fallback;
}

/**
 * Build a CSS background string (`conic-gradient` or solid hex) showing every
 * chosen zone color in equal proportion around the circle.
 */
export function buildCustomSwatchGradient(
  zoneColors: Record<string, string>,
  orderedZones?: string[],
): string {
  const keys = orderedZones?.length ? orderedZones : Object.keys(zoneColors);
  const colors = keys
    .map((key) => zoneColors[key])
    .filter((value): value is string => Boolean(value));

  const list = colors.length > 0 ? colors : Object.values(zoneColors).filter(Boolean);
  if (list.length === 0) return '#111111';
  if (list.length === 1) return list[0];

  const stops = list.map((color, index) => {
    const start = ((index / list.length) * 100).toFixed(2);
    const end = (((index + 1) / list.length) * 100).toFixed(2);
    return `${color} ${start}% ${end}%`;
  });
  return `conic-gradient(from -90deg, ${stops.join(', ')})`;
}

export function zonesEqual(
  a: Record<string, string> | null | undefined,
  b: Record<string, string> | null | undefined,
): boolean {
  if (!a || !b) return false;
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  return keysA.every((key) => normalizeHex(a[key]) === normalizeHex(b[key]));
}

/**
 * Build a compact Design Code (<= maxChars) for Wix's `Design Code` cart/order modifier.
 * Uses the saved design's CMS ID when available, otherwise encodes zone hex colors as `KIX-<HEX>-...`.
 */
export function buildDesignCode(
  zoneColors: Record<string, string>,
  orderedZones?: string[],
  savedDesignId?: string | null,
  maxChars = 64,
): string {
  const saved = savedDesignId?.trim();
  if (saved) return saved.slice(0, maxChars);

  const keys = orderedZones?.length ? orderedZones : Object.keys(zoneColors).sort();
  const hexes = keys
    .map((key) => zoneColors[key])
    .filter((v): v is string => Boolean(v))
    .map((hex) => normalizeHex(hex).replace('#', ''));

  const raw = hexes.length > 0 ? `KIX-${hexes.join('-')}` : 'KIX-CUSTOM';
  return raw.slice(0, maxChars);
}
