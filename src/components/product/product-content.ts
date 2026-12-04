import type { Category, ProductDetail, ProductSummary } from '../../wix/storefront/types';

/** First paragraph of a Wix description, plus the rest for "About This Product". */
export function splitDescription(html: string): { summaryHtml: string; aboutHtml: string } {
  const paragraphs = html.match(/<p\b[^>]*>[\s\S]*?<\/p>/gi) ?? [];
  if (paragraphs.length === 0) return { summaryHtml: html.trim(), aboutHtml: '' };
  return { summaryHtml: paragraphs[0] ?? '', aboutHtml: paragraphs.slice(1).join('') };
}

/** Plain text from the small HTML subset Wix allows (p, br, strong, em, lists). */
export function stripHtml(html: string): string {
  if (!html) return '';
  const decoded = html
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/(p|li|div|h[1-6])>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => String.fromCodePoint(Number.parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec: string) => String.fromCodePoint(Number.parseInt(dec, 10)))
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/g, "'");
  return decoded.replace(/\s+/g, ' ').trim();
}

/** The merchant's "Features" section, one plain-text item per paragraph or list item. */
export function featureItems(product: ProductDetail): string[] {
  const section = product.infoSections.find((item) => /feature/i.test(item.title));
  if (!section) return [];
  const blocks =
    section.html.match(/<p\b[^>]*>[\s\S]*?<\/p>/gi) ??
    section.html.match(/<li\b[^>]*>[\s\S]*?<\/li>/gi) ??
    [];
  return blocks.map(stripHtml).filter(Boolean);
}

/** The plain text of the info section whose title matches, or null. */
export function infoText(product: ProductDetail, pattern: RegExp): string | null {
  const section = product.infoSections.find((item) => pattern.test(item.title));
  const text = section ? stripHtml(section.html) : '';
  return text || null;
}

/** Info sections that do not already map to a named detail row. */
export function extraDetails(product: ProductDetail): { title: string; text: string }[] {
  return product.infoSections
    .filter((item) => !/feature|material|care/i.test(item.title))
    .map((item) => ({ title: item.title, text: stripHtml(item.html) }))
    .filter((item) => item.text.length > 0);
}

/** First and last Size choice, in catalog order; null when the product has no text size option. */
export function sizeRange(product: ProductDetail): { first: string; last: string } | null {
  const option = product.options.find((item) => /size/i.test(item.name) && !item.isColor) ?? product.options.find((item) => !item.isColor);
  if (!option || option.choices.length === 0) return null;
  const names = option.choices.map((choice) => choice.name);
  return { first: names[0] ?? '', last: names[names.length - 1] ?? '' };
}

/** "Men's Shoe" / "Women's Shoe" / "Kids' Shoe" from the product's gender category, or "". */
export function eyebrowFor(product: ProductDetail, categories: Category[]): string {
  const ids = new Set(product.categoryIds);
  const genders: { slug: string; label: string }[] = [
    { slug: 'men', label: "Men's Shoe" },
    { slug: 'women', label: "Women's Shoe" },
    { slug: 'kids', label: "Kids' Shoe" },
  ];
  return genders.find((gender) => categories.some((category) => category.slug === gender.slug && ids.has(category.id)))?.label ?? '';
}

/** Sport products first, then gender products; de-duplicated, current product removed. */
export function pickRelated(lists: ProductSummary[][], currentId: string, limit = 4): ProductSummary[] {
  const seen = new Set<string>([currentId]);
  const out: ProductSummary[] = [];
  for (const list of lists) {
    for (const product of list) {
      if (seen.has(product.id)) continue;
      seen.add(product.id);
      out.push(product);
      if (out.length === limit) return out;
    }
  }
  return out;
}
