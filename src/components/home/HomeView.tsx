import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import {
  HOME_BLEND_IDS,
  HOME_FOOTER_COLUMNS,
  HOME_HERO_SLIDES,
  HOME_MEMBER_PERKS,
  HOME_PROMO_SLIDES,
  HOME_TILE_BACKGROUNDS,
  INITIAL_HOME_CART,
  NAV_ITEMS,
} from '../../data/mock';
import type { Cart, CartLine, Category, ProductSummary } from '../../wix/storefront/types';
import {
  BenefitCard,
  Button,
  CartPreviewDrawer,
  CategoryCard,
  ProductCard,
  SiteFooter,
  SiteHeader,
} from '../ui/react';

export interface HomeViewProps {
  categories: Category[];
  newArrivals: ProductSummary[];
  popularProducts: ProductSummary[];
}

function parsePriceNumber(priceLabel: string): number {
  const num = Number(priceLabel.replace(/[^0-9.]/g, ''));
  return Number.isFinite(num) ? num : 0;
}

function formatMoney(amount: number): string {
  return `$${amount.toLocaleString('en-US')}`;
}

function recomputeCart(lines: CartLine[]): Cart {
  const itemCount = lines.reduce((sum, line) => sum + line.quantity, 0);
  const totalAmount = lines.reduce(
    (sum, line) => sum + parsePriceNumber(line.unitPrice) * line.quantity,
    0,
  );
  const formatted = formatMoney(totalAmount);
  return {
    ...INITIAL_HOME_CART,
    lines,
    itemCount,
    subtotal: formatted,
    total: formatted,
  };
}

/** Complete Kix landing page composed strictly from design system primitives and Wix DTO shapes. */
export function HomeView({ categories, newArrivals, popularProducts }: HomeViewProps) {
  const [activeNav, setActiveNav] = useState<string>('MEN');
  const [heroIndex, setHeroIndex] = useState<number>(0);
  const [promoIndex, setPromoIndex] = useState<number>(0);
  const [cart, setCart] = useState<Cart>(INITIAL_HOME_CART);
  const [cartOpen, setCartOpen] = useState<boolean>(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  const heroSlide = HOME_HERO_SLIDES[heroIndex] ?? HOME_HERO_SLIDES[0];
  const promoSlide = HOME_PROMO_SLIDES[promoIndex] ?? HOME_PROMO_SLIDES[0];

  function notify(message: string) {
    setToast(message);
    if (toastTimer.current) {
      window.clearTimeout(toastTimer.current);
    }
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && cartOpen) {
        setCartOpen(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (toastTimer.current) {
        window.clearTimeout(toastTimer.current);
      }
    };
  }, [cartOpen]);

  function addProductToBag(product: ProductSummary) {
    const unitPrice = product.price;
    const imageUrl = product.imageUrl;

    setCart((prev) => {
      const existing = prev.lines.find((line) => line.lineItemId === product.id);
      const nextLines: CartLine[] = existing
        ? prev.lines.map((line) => {
            if (line.lineItemId !== product.id) return line;
            const nextQty = Math.min(10, line.quantity + 1);
            return {
              ...line,
              quantity: nextQty,
              linePrice: formatMoney(parsePriceNumber(line.unitPrice) * nextQty),
            };
          })
        : [
            ...prev.lines,
            {
              lineItemId: product.id,
              productName: product.name,
              quantity: 1,
              unitPrice,
              linePrice: unitPrice,
              compareAtLinePrice: product.compareAtPrice,
              availableQuantity: 10,
              imageUrl,
              productUrl: `/products/${product.slug}`,
              descriptionLines: [],
              status: 'IN_STOCK',
              subscription: '',
            },
          ];

      return recomputeCart(nextLines);
    });

    setCartOpen(true);
    notify(`Added ${product.name} to bag`);
  }

  function updateLineQty(lineItemId: string, qty: number) {
    setCart((prev) => {
      const nextLines = prev.lines.map((line) => {
        if (line.lineItemId !== lineItemId) return line;
        return {
          ...line,
          quantity: qty,
          linePrice: formatMoney(parsePriceNumber(line.unitPrice) * qty),
        };
      });
      return recomputeCart(nextLines);
    });
  }

  function removeLine(lineItemId: string) {
    setCart((prev) => recomputeCart(prev.lines.filter((line) => line.lineItemId !== lineItemId)));
  }

  function stepHero(delta: number) {
    setHeroIndex((prev) => (prev + delta + HOME_HERO_SLIDES.length) % HOME_HERO_SLIDES.length);
  }

  return (
    <div className="home-page">
      <SiteHeader
        navItems={NAV_ITEMS}
        activeNav={activeNav}
        bagCount={cart.itemCount}
        onSelectNav={(item) => {
          setActiveNav(item);
          notify(`${item} collection — catalog route ready next`);
        }}
        onOpenBag={() => setCartOpen(true)}
        onOpenProfile={() => {
          window.location.href = '/sign-in';
        }}
        onBrandClick={() => {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      <main className="home-container">
        {/* Hero Carousel */}
        <section aria-label="Featured Release">
          <div className="kix-banner-card kix-banner-card--hero">
            <div className="kix-banner-copy">
              <p className="kix-banner-eyebrow">{heroSlide.eyebrow}</p>
              <h1 className="kix-banner-title">{heroSlide.title}</h1>
              <p className="kix-banner-sub">{heroSlide.subtitle}</p>
              <Button
                variant="primary"
                showChevron={false}
                className="kix-btn--compact"
                onClick={() => notify(`${heroSlide.title} — product page coming next`)}
              >
                {heroSlide.ctaLabel}
              </Button>
            </div>

            <div className={`kix-banner-media ${heroSlide.blendImage ? 'kix-tile-blend' : ''}`.trim()}>
              <img src={heroSlide.imageUrl} alt={heroSlide.title} />
            </div>

            <div className="kix-carousel-dots kix-carousel-dots--hero" role="tablist" aria-label="Hero slides">
              {HOME_HERO_SLIDES.map((slide, idx) => (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === heroIndex}
                  aria-label={`Show ${slide.title}`}
                  className={`kix-carousel-dot ${idx === heroIndex ? 'is-active' : ''}`.trim()}
                  onClick={() => setHeroIndex(idx)}
                />
              ))}
            </div>

            <div className="kix-carousel-arrows">
              <button
                type="button"
                className="kix-carousel-arrow"
                aria-label="Previous hero slide"
                onClick={() => stepHero(-1)}
              >
                <ArrowLeft size={16} strokeWidth={1.75} />
              </button>
              <button
                type="button"
                className="kix-carousel-arrow"
                aria-label="Next hero slide"
                onClick={() => stepHero(1)}
              >
                <ArrowRight size={16} strokeWidth={1.75} />
              </button>
            </div>
          </div>
        </section>

        {/* Shop by Category */}
        <section className="home-section" aria-labelledby="heading-categories">
          <div className="home-section-head">
            <h2 id="heading-categories" className="home-section-title">
              Shop by Category
            </h2>
            <button
              type="button"
              className="home-view-all"
              onClick={() => notify('Full category directory coming on /shop')}
            >
              View All
            </button>
          </div>

          <div className="home-cat-grid">
            {categories.map((category) => (
              <CategoryCard
                key={category.id}
                category={category}
                tileBg={HOME_TILE_BACKGROUNDS[category.id] ?? 'var(--tile-sand)'}
                blendImage={HOME_BLEND_IDS.has(category.id)}
                onSelect={(cat) => notify(`${cat.name} category — /category/${cat.slug} coming next`)}
              />
            ))}
          </div>
        </section>

        {/* New Arrivals */}
        <section className="home-section" aria-labelledby="heading-new-arrivals">
          <div className="home-section-head">
            <h2 id="heading-new-arrivals" className="home-section-title">
              New Arrivals
            </h2>
            <button
              type="button"
              className="home-view-all"
              onClick={() => notify('All new arrivals coming on /shop')}
            >
              View All
            </button>
          </div>

          <div className="home-arrivals-grid">
            {newArrivals.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                tileBg={HOME_TILE_BACKGROUNDS[product.id] ?? 'var(--tile-sand)'}
                blendImage={HOME_BLEND_IDS.has(product.id)}
                tileClassName="kix-product-tile--arrivals"
                priceLayout="inline"
                showRating={false}
                onSelect={(item) => notify(`${item.name} — product page coming next`)}
                onAddToBag={addProductToBag}
              />
            ))}
          </div>
        </section>

        {/* Mid-page Limited Collection Promo Carousel */}
        <section aria-label="Limited Collection">
          <div className="kix-banner-card kix-banner-card--promo">
            <div className="kix-banner-copy">
              <p className="kix-banner-eyebrow">{promoSlide.eyebrow}</p>
              <h2 className="kix-banner-title kix-banner-title--promo">{promoSlide.title}</h2>
              <p className="kix-banner-sub">{promoSlide.subtitle}</p>
              <Button
                variant="primary"
                showChevron={false}
                className="kix-btn--compact"
                onClick={() => notify(`${promoSlide.eyebrow} — collection view coming next`)}
              >
                {promoSlide.ctaLabel}
              </Button>
            </div>

            <div className={`kix-banner-media ${promoSlide.blendImage ? 'kix-tile-blend' : ''}`.trim()}>
              <img src={promoSlide.imageUrl} alt={promoSlide.title} />
            </div>

            <div className="kix-carousel-dots kix-carousel-dots--promo" role="tablist" aria-label="Collection slides">
              {HOME_PROMO_SLIDES.map((slide, idx) => (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === promoIndex}
                  aria-label={`Show ${slide.title}`}
                  className={`kix-carousel-dot kix-carousel-dot--light ${idx === promoIndex ? 'is-active' : ''}`.trim()}
                  onClick={() => setPromoIndex(idx)}
                />
              ))}
            </div>
          </div>
        </section>

        {/* Popular Right Now */}
        <section className="home-section" aria-labelledby="heading-popular">
          <div className="home-section-head">
            <h2 id="heading-popular" className="home-section-title">
              Popular Right Now
            </h2>
            <button
              type="button"
              className="home-view-all"
              onClick={() => notify('All popular shoes coming on /shop')}
            >
              View All
            </button>
          </div>

          <div className="home-popular-grid">
            {popularProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                tileBg={HOME_TILE_BACKGROUNDS[product.id] ?? 'var(--tile-sand)'}
                blendImage={HOME_BLEND_IDS.has(product.id)}
                priceLayout="stacked"
                showRating={false}
                onSelect={(item) => notify(`${item.name} — product page coming next`)}
                onAddToBag={addProductToBag}
              />
            ))}
          </div>
        </section>

        {/* Members Get More */}
        <section className="home-section" aria-labelledby="heading-members">
          <div className="home-section-head">
            <h2 id="heading-members" className="home-section-title">
              Members Get More
            </h2>
          </div>

          <div className="home-benefits-grid">
            {HOME_MEMBER_PERKS.map((perk) => (
              <BenefitCard key={perk.id} perk={perk} />
            ))}
          </div>
        </section>
      </main>

      <SiteFooter
        columns={HOME_FOOTER_COLUMNS}
        onLinkClick={(label, slug) => {
          if (slug === 'design-system') {
            window.location.href = '/design-system';
            return;
          }
          notify(`${label} page coming next`);
        }}
        onSubscribe={(email) => notify(`Subscribed ${email} to Kix drop alerts`)}
        onSocialClick={(network) => notify(`Kix ${network} channel`)}
      />

      <CartPreviewDrawer
        open={cartOpen}
        cart={cart}
        onClose={() => setCartOpen(false)}
        onUpdateQty={updateLineQty}
        onRemoveLine={removeLine}
        onCheckout={() => notify(`Proceeding to Wix Checkout (${cart.itemCount} items, ${cart.subtotal})`)}
      />

      {toast && (
        <div className="ds-toast" role="status" aria-live="polite">
          <span className="ds-toast-dot" aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
