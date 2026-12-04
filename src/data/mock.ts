import type { Cart, Category, ProductSummary } from '../wix/storefront/types';

export interface ColorToken {
  id: string;
  name: string;
  hex: string;
  cssVar: string;
  hasLightBorder?: boolean;
}

export interface TypeScaleItem {
  id: string;
  label: string;
  spec: string;
  fontSizePx: number;
  lineHeightPx: number;
  cssVar: string;
}

export interface ProductCardDto {
  id: string;
  slug: string;
  name: string;
  category: string;
  price: number;
  compareAtPrice?: number;
  rating: number;
  tileBg: string;
  badge?: {
    label: string;
    variant: 'new-release' | 'discount';
  };
  image: string;
}

export interface ThumbnailView {
  id: string;
  label: string;
  image: string;
}

export interface SwatchOption {
  id: string;
  name: string;
  hex: string;
}

export interface BadgeItem {
  id: string;
  label: string;
  variant: 'new-release' | 'discount' | 'bestseller' | 'limited' | 'in-stock' | 'customizable';
}

export const BRAND_COLORS: ColorToken[] = [
  { id: 'primary', name: 'Primary', hex: '#E10600', cssVar: '--color-primary' },
  { id: 'black', name: 'Black', hex: '#111111', cssVar: '--color-black' },
  { id: 'background', name: 'Background', hex: '#F7F1E9', cssVar: '--color-bg', hasLightBorder: true },
  { id: 'surface', name: 'Surface', hex: '#EDE3DB', cssVar: '--color-surface', hasLightBorder: true },
  { id: 'text-secondary', name: 'Text Secondary', hex: '#6B7280', cssVar: '--color-text-secondary' },
  { id: 'success', name: 'Success', hex: '#2F6B3A', cssVar: '--color-success' },
  { id: 'warning', name: 'Warning', hex: '#F6A21A', cssVar: '--color-warning' },
  { id: 'info', name: 'Info', hex: '#2563EB', cssVar: '--color-info' },
  { id: 'sale', name: 'Sale', hex: '#FF6B6B', cssVar: '--color-sale' },
  { id: 'border', name: 'Border', hex: '#E5E7EB', cssVar: '--color-border', hasLightBorder: true },
];

export const TYPE_SCALE: TypeScaleItem[] = [
  { id: 'display', label: 'Display', spec: '56/64', fontSizePx: 56, lineHeightPx: 64, cssVar: '--text-display' },
  { id: 'h1', label: 'H1', spec: '40/48', fontSizePx: 40, lineHeightPx: 48, cssVar: '--text-h1' },
  { id: 'h2', label: 'H2', spec: '32/40', fontSizePx: 32, lineHeightPx: 40, cssVar: '--text-h2' },
  { id: 'h3', label: 'H3', spec: '24/32', fontSizePx: 24, lineHeightPx: 32, cssVar: '--text-h3' },
  { id: 'body', label: 'Body', spec: '16/24', fontSizePx: 16, lineHeightPx: 24, cssVar: '--text-body' },
  { id: 'small', label: 'Small', spec: '14/20', fontSizePx: 14, lineHeightPx: 20, cssVar: '--text-small' },
  { id: 'caption', label: 'Caption', spec: '12/16', fontSizePx: 12, lineHeightPx: 16, cssVar: '--text-caption' },
];

export const NAV_ITEMS = ['MEN', 'WOMEN', 'KIDS', 'CUSTOMIZE', 'MEMBERSHIP'] as const;

export const BREADCRUMB_ITEMS = ['Home', 'Men', 'Kix Velocity Stride', 'Customize'] as const;

export const CATEGORY_PILLS = ['All', 'Running', 'Basketball', 'Skate', 'Training', 'Lifestyle'] as const;

export const PRODUCT_CARDS: ProductCardDto[] = [
  {
    id: 'kix-apex-1-retro',
    slug: 'kix-apex-1-retro',
    name: 'KIX APEX 1 RETRO',
    category: 'Basketball',
    price: 229,
    rating: 5,
    tileBg: 'var(--tile-sand)',
    image: '/images/shoes/apex-retro.png',
  },
  {
    id: 'kix-stride-1-high',
    slug: 'kix-stride-1-high',
    name: 'KIX STRIDE 1 HIGH',
    category: 'Lifestyle',
    price: 89,
    rating: 5,
    tileBg: 'var(--tile-mint)',
    image: '/images/shoes/stride-high.png',
  },
  {
    id: 'kix-zoom-tempo',
    slug: 'kix-zoom-tempo',
    name: 'KIX ZOOM TEMPO',
    category: 'Skate',
    price: 229,
    rating: 4,
    tileBg: 'var(--tile-peach)',
    badge: { label: 'NEW', variant: 'new-release' },
    image: '/images/shoes/zoom-tempo.png',
  },
  {
    id: 'kix-span-ii-pro',
    slug: 'kix-span-ii-pro',
    name: 'KIX SPAN II PRO',
    category: 'Running',
    price: 309,
    compareAtPrice: 369,
    rating: 4,
    tileBg: 'var(--tile-pink)',
    badge: { label: '16% OFF', variant: 'discount' },
    image: '/images/shoes/span-pro.png',
  },
];

export const THUMBNAIL_VIEWS: ThumbnailView[] = [
  { id: 'side', label: 'Side', image: '/images/shoes/thumb-side.png' },
  { id: 'front', label: 'Front', image: '/images/shoes/thumb-front.png' },
  { id: 'back', label: 'Back', image: '/images/shoes/thumb-back.png' },
  { id: 'top', label: 'Top', image: '/images/shoes/thumb-top.png' },
  { id: 'bottom', label: 'Bottom', image: '/images/shoes/thumb-bottom.png' },
  { id: '3d-view', label: '3D View', image: '/images/shoes/thumb-3d.png' },
];

export const SELECTOR_COLORS: SwatchOption[] = [
  { id: 'white', name: 'Cloud White', hex: '#FFFFFF' },
  { id: 'black', name: 'Core Black', hex: '#111111' },
  { id: 'red', name: 'Kix Red', hex: '#E10600' },
  { id: 'navy', name: 'Deep Navy', hex: '#1E3A5F' },
  { id: 'olive', name: 'Field Olive', hex: '#3F4D2B' },
];

export const SELECTOR_SIZES = ['7', '7.5', '8', '8.5', '9', '9.5', '10', '10.5', '11', '12'] as const;

export const BADGE_ITEMS: BadgeItem[] = [
  { id: 'new-release', label: 'NEW RELEASE', variant: 'new-release' },
  { id: 'discount', label: '16% OFF', variant: 'discount' },
  { id: 'bestseller', label: 'BESTSELLER', variant: 'bestseller' },
  { id: 'limited', label: 'LIMITED', variant: 'limited' },
  { id: 'in-stock', label: 'IN STOCK', variant: 'in-stock' },
  { id: 'customizable', label: 'CUSTOMIZABLE', variant: 'customizable' },
];

/* ==========================================================================
   Storefront Home Page Data (shaped as wix-headless-kit DTOs)
   ========================================================================== */

export interface HomeBannerSlide {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  targetSlug: string;
  targetType: 'product' | 'category';
  productId?: string;
  imageUrl: string;
  blendImage?: boolean;
}

export interface MemberPerkItem {
  id: string;
  icon: 'truck' | 'rotate' | 'lock';
  title: string;
  description: string;
}

export interface FooterColumn {
  title: string;
  links: { label: string; slug: string }[];
}

function makeProductSummary(input: {
  id: string;
  slug: string;
  name: string;
  price: string;
  compareAtPrice?: string | null;
  ribbon?: string | null;
  imageUrl: string;
  hoverImageUrl?: string;
  optionsSummary?: string;
  swatches?: string[];
}): ProductSummary {
  const ribbon = input.ribbon ?? null;
  return {
    id: input.id,
    slug: input.slug,
    name: input.name,
    price: input.price,
    maxPrice: input.price,
    fromPrice: false,
    compareAtPrice: input.compareAtPrice ?? null,
    discountNames: [],
    pricePerUnit: null,
    ribbon,
    ribbons: ribbon ? [ribbon] : [],
    minPriceVariantId: `${input.id}-default`,
    availability: 'IN_STOCK',
    preorder: false,
    hasSubscriptions: false,
    imageUrl: input.imageUrl,
    hoverImageUrl: input.hoverImageUrl ?? input.imageUrl,
    optionsSummary: input.optionsSummary ?? '5 colors · 10 sizes',
    swatches: input.swatches ?? ['#111111', '#E10600', '#FFFFFF'],
    quickAddable: true,
  };
}

export const HOME_TILE_BACKGROUNDS: Record<string, string> = {
  lifestyle: 'var(--tile-sand)',
  running: 'var(--tile-mint)',
  basketball: 'var(--tile-peach)',
  skate: 'var(--tile-pink)',
  training: 'var(--tile-lavender)',
  'kix-court-1-retro': 'var(--tile-sand)',
  'kix-strap-high-lx': 'var(--tile-blush)',
  'kix-summit-high': 'var(--tile-mint)',
  'kix-meridian-premium': 'var(--tile-sand)',
  'kix-nightshift-high': 'var(--tile-mint)',
  'kix-orbit-high': 'var(--tile-lilac)',
  'kix-sandlot-suede': 'var(--tile-peach)',
  'kix-circuit-trainer': 'var(--tile-lavender)',
  'kix-drill-tr': 'var(--tile-peach)',
  'kix-mini-court': 'var(--tile-lilac)',
  'kix-pacer-2': 'var(--tile-pink)',
  'kix-tempo-run': 'var(--tile-mint)',
};

export const HOME_BLEND_IDS = new Set<string>();

export const HOME_CATEGORIES: Category[] = [
  {
    id: 'cat-lifestyle',
    slug: 'lifestyle',
    name: 'Lifestyle',
    description: 'Everyday silhouettes built for street movement.',
    imageUrl: '/images/unsplash/cream-gum-sneaker.jpg',
    parentId: null,
    index: 0,
    productCount: 18,
    breadcrumbs: [],
  },
  {
    id: 'cat-running',
    slug: 'running',
    name: 'Running',
    description: 'Lightweight cushioned trainers engineered for tempo miles.',
    imageUrl: '/images/unsplash/olive-knit-sneaker.jpg',
    parentId: null,
    index: 1,
    productCount: 14,
    breadcrumbs: [],
  },
  {
    id: 'cat-basketball',
    slug: 'basketball',
    name: 'Basketball',
    description: 'High-support court silhouettes with responsive grip.',
    imageUrl: '/images/unsplash/suede-color-sneaker.jpg',
    parentId: null,
    index: 2,
    productCount: 12,
    breadcrumbs: [],
  },
  {
    id: 'cat-skate',
    slug: 'skate',
    name: 'Skate',
    description: 'Vulcanized boardfeel and reinforced suede uppers.',
    imageUrl: '/images/unsplash/navy-minimal-sneaker.jpg',
    parentId: null,
    index: 3,
    productCount: 9,
    breadcrumbs: [],
  },
  {
    id: 'cat-training',
    slug: 'training',
    name: 'Training',
    description: 'Low-profile stability built for every session.',
    imageUrl: '/images/unsplash/sand-court-sneaker.jpg',
    parentId: null,
    index: 4,
    productCount: 11,
    breadcrumbs: [],
  },
];

export const HOME_NEW_ARRIVALS: ProductSummary[] = [
  makeProductSummary({
    id: 'kix-apex-1-retro',
    slug: 'kix-apex-1-retro',
    name: 'KIX APEX 1 RETRO',
    price: '$229',
    imageUrl: '/images/unsplash/sand-stone-sneaker.jpg',
  }),
  makeProductSummary({
    id: 'kix-stride-1-high',
    slug: 'kix-stride-1-high',
    name: 'KIX STRIDE 1 HIGH',
    price: '$89',
    imageUrl: '/images/unsplash/studio-box-sneaker.jpg',
  }),
  makeProductSummary({
    id: 'kix-velocity-low',
    slug: 'kix-velocity-low',
    name: 'KIX VELOCITY LOW',
    price: '$279',
    imageUrl: '/images/unsplash/cream-gum-sneaker.jpg',
  }),
];

export const HOME_POPULAR_PRODUCTS: ProductSummary[] = [
  makeProductSummary({
    id: 'kix-tanko-high-pro',
    slug: 'kix-tanko-high-pro',
    name: 'KIX TANKO HIGH PRO',
    price: '$349',
    imageUrl: '/images/unsplash/olive-knit-sneaker.jpg',
  }),
  makeProductSummary({
    id: 'kix-zoom-tempo',
    slug: 'kix-zoom-tempo',
    name: 'KIX ZOOM TEMPO',
    price: '$229',
    imageUrl: '/images/unsplash/sand-court-sneaker.jpg',
  }),
  makeProductSummary({
    id: 'kix-span-ii-pro',
    slug: 'kix-span-ii-pro',
    name: 'KIX SPAN II PRO',
    price: '$309',
    imageUrl: '/images/unsplash/stone-pair-sneaker.jpg',
  }),
  makeProductSummary({
    id: 'kix-huarache-air',
    slug: 'kix-huarache-air',
    name: 'KIX HUARACHE AIR',
    price: '$95',
    imageUrl: '/images/unsplash/suede-color-sneaker.jpg',
  }),
];

export const HOME_HERO_SLIDES: HomeBannerSlide[] = [
  {
    id: 'hero-court-1-retro',
    eyebrow: 'NEW RELEASE',
    title: 'KIX COURT 1 RETRO',
    subtitle: 'Timeless style. Reimagined for today.',
    ctaLabel: 'Shop Now',
    targetSlug: 'kix-court-1-retro',
    targetType: 'product',
    imageUrl: '',
    blendImage: false,
  },
  {
    id: 'hero-strap-high-lx',
    eyebrow: '3D STUDIO',
    title: 'KIX STRAP HIGH LX',
    subtitle: 'High-top silhouette ready to customize in 3D.',
    ctaLabel: 'Shop Now',
    targetSlug: 'kix-strap-high-lx',
    targetType: 'product',
    imageUrl: '',
    blendImage: false,
  },
  {
    id: 'hero-summit-high',
    eyebrow: 'SEASON DROP',
    title: 'KIX SUMMIT HIGH',
    subtitle: 'Full-grain comfort built for daily momentum.',
    ctaLabel: 'Shop Now',
    targetSlug: 'kix-summit-high',
    targetType: 'product',
    imageUrl: '',
    blendImage: false,
  },
  {
    id: 'hero-pacer-2',
    eyebrow: 'TRACK EDITION',
    title: 'KIX PACER 2',
    subtitle: 'Responsive cushioning tuned for fast miles.',
    ctaLabel: 'Shop Now',
    targetSlug: 'kix-pacer-2',
    targetType: 'product',
    imageUrl: '',
    blendImage: false,
  },
];

export const HOME_PROMO_SLIDES: HomeBannerSlide[] = [
  {
    id: 'promo-next',
    eyebrow: 'LIMITED COLLECTION',
    title: "BUILT FOR WHAT'S NEXT",
    subtitle: 'Icons, reimagined.',
    ctaLabel: 'Explore',
    targetSlug: 'sports',
    targetType: 'category',
    imageUrl: '',
    blendImage: false,
  },
  {
    id: 'promo-lifestyle',
    eyebrow: 'COURT ARCHIVE',
    title: 'SHAPE EVERY DETAIL',
    subtitle: 'Heritage leather built for daily movement.',
    ctaLabel: 'Explore',
    targetSlug: 'lifestyle',
    targetType: 'category',
    imageUrl: '',
    blendImage: false,
  },
  {
    id: 'promo-skate',
    eyebrow: 'STREET PACK',
    title: 'CRAFTED FOR MOTION',
    subtitle: 'Suede grip tuned for concrete.',
    ctaLabel: 'Explore',
    targetSlug: 'skate',
    targetType: 'category',
    imageUrl: '',
    blendImage: false,
  },
  {
    id: 'promo-run',
    eyebrow: 'TRACK EDITION',
    title: 'LIGHT ON EVERY MILE',
    subtitle: 'Clean lines, zero drag.',
    ctaLabel: 'Explore',
    targetSlug: 'running',
    targetType: 'category',
    imageUrl: '',
    blendImage: false,
  },
];

export const HOME_MEMBER_PERKS: MemberPerkItem[] = [
  {
    id: 'perk-delivery',
    icon: 'truck',
    title: 'Member Delivery',
    description: 'Track orders and delivery updates in your account',
  },
  {
    id: 'perk-builds',
    icon: 'rotate',
    title: 'Saved 3D Builds',
    description: 'Keep custom colorways and sizes ready anytime',
  },
  {
    id: 'perk-access',
    icon: 'lock',
    title: 'Exclusive Access',
    description: 'Early drops & member-only Kix releases',
  },
];

export const HOME_FOOTER_COLUMNS: FooterColumn[] = [
  {
    title: 'Shop',
    links: [
      { label: 'Men', slug: 'men' },
      { label: 'Women', slug: 'women' },
      { label: 'Kids', slug: 'kids' },
      { label: 'Customize', slug: 'customize' },
      { label: 'Sale', slug: 'sale' },
    ],
  },
  {
    title: 'Support',
    links: [
      { label: 'Help Center', slug: 'help' },
      { label: 'Shipping', slug: 'shipping' },
      { label: 'Returns', slug: 'returns' },
      { label: 'Order Status', slug: 'orders' },
      { label: 'Size Guide', slug: 'size-guide' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About Kix', slug: 'about' },
      { label: 'Sustainability', slug: 'sustainability' },
      { label: 'Careers', slug: 'careers' },
      { label: 'Design System', slug: 'design-system' },
      { label: 'News', slug: 'news' },
    ],
  },
];

export const INITIAL_HOME_CART: Cart = {
  lines: [],
  itemCount: 0,
  subtotal: '$0',
  discount: '',
  discounts: [],
  fees: [],
  taxes: [],
  pricesIncludeTax: false,
  total: '$0',
  coupon: null,
  note: '',
  currency: 'USD',
};
