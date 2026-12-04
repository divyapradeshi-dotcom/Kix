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
  type HomeBannerSlide,
} from '../../data/mock';
import { useCart } from '../../hooks/storefront/useCart';
import { track } from '../../scripts/analytics';
import { imgAttrs } from '../../wix/media';
import type { Category, ProductSummary } from '../../wix/storefront/types';
import {
  BenefitCard,
  Button,
  CartPreviewDrawer,
  CategoryCard,
  ProductCard,
  SiteFooter,
  SiteHeader,
} from '../ui/react';
import type { NavHrefs } from '../../data/nav';
import { QuickAddModal } from './QuickAddModal';

export interface HomeViewProps {
  categories: Category[];
  newArrivals: ProductSummary[];
  popularProducts: ProductSummary[];
  heroSlides?: HomeBannerSlide[];
  promoSlides?: HomeBannerSlide[];
  navHrefs: NavHrefs;
  catalogError?: boolean;
}

/** Complete Kix landing page wired to live Wix Stores data, Wix Cart V2, and PostHog analytics. */
export function HomeView({
  categories,
  newArrivals,
  popularProducts,
  heroSlides = HOME_HERO_SLIDES,
  promoSlides = HOME_PROMO_SLIDES,
  navHrefs,
  catalogError = false,
}: HomeViewProps) {
  const {
    cart: liveCart,
    itemCount,
    busy: cartBusy,
    error: cartError,
    open: cartOpen,
    pendingProductId,
    addToCart,
    openCart,
    closeCart,
    updateQuantity,
    removeLine,
    applyCoupon,
    removeCoupon,
    setNote,
    checkout,
  } = useCart();

  const [activeNav, setActiveNav] = useState<string>('MEN');
  const [heroIndex, setHeroIndex] = useState<number>(0);
  const [promoIndex, setPromoIndex] = useState<number>(0);
  const [quickAddTarget, setQuickAddTarget] = useState<{
    product: ProductSummary;
    section: 'new_arrivals' | 'popular';
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  const cart = liveCart ?? INITIAL_HOME_CART;
  const heroSlide = heroSlides[heroIndex] ?? heroSlides[0];
  const promoSlide = promoSlides[promoIndex] ?? promoSlides[0];

  const heroImg = heroSlide?.imageUrl
    ? imgAttrs(heroSlide.imageUrl, '(min-width: 1024px) 44vw, 92vw')
    : null;
  const promoImg = promoSlide?.imageUrl
    ? imgAttrs(promoSlide.imageUrl, '(min-width: 1024px) 42vw, 92vw')
    : null;

  function notify(message: string) {
    setToast(message);
    if (toastTimer.current) {
      window.clearTimeout(toastTimer.current);
    }
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }

  useEffect(() => {
    return () => {
      if (toastTimer.current) {
        window.clearTimeout(toastTimer.current);
      }
    };
  }, []);

  function navigateTo(path: string) {
    window.location.href = path;
  }

  function stepHero(delta: number) {
    if (!heroSlides.length) return;
    setHeroIndex((prev) => (prev + delta + heroSlides.length) % heroSlides.length);
  }

  function handleSelectNav(item: string) {
    setActiveNav(item);
    if (item === 'MEN' || item === 'WOMEN' || item === 'KIDS') {
      const href = item === 'MEN' ? navHrefs.MEN : item === 'WOMEN' ? navHrefs.WOMEN : navHrefs.KIDS;
      track(
        'category_clicked',
        {
          category_id: item.toLowerCase(),
          category_slug: item.toLowerCase(),
          position: NAV_ITEMS.indexOf(item as (typeof NAV_ITEMS)[number]),
          source: 'header_nav',
        },
        { immediate: true },
      );
      navigateTo(href);
      return;
    }
    if (item === 'CUSTOMIZE') {
      navigateTo('/shop');
      return;
    }
    if (item === 'MEMBERSHIP') {
      navigateTo('/account');
    }
  }

  function handleHeroCta() {
    if (!heroSlide) return;
    track(
      'promotion_clicked',
      {
        promotion_id: heroSlide.id,
        promotion_type: 'hero',
        slide_index: heroIndex,
        target_slug: heroSlide.targetSlug,
        target_type: heroSlide.targetType,
      },
      { immediate: true },
    );
    if (heroSlide.productId) {
      track(
        'product_clicked',
        {
          product_id: heroSlide.productId,
          product_slug: heroSlide.targetSlug,
          section: 'hero',
          position: heroIndex,
        },
        { immediate: true },
      );
    }
    navigateTo(`/products/${encodeURIComponent(heroSlide.targetSlug)}`);
  }

  function handlePromoCta() {
    if (!promoSlide) return;
    track(
      'promotion_clicked',
      {
        promotion_id: promoSlide.id,
        promotion_type: 'limited_collection',
        slide_index: promoIndex,
        target_slug: promoSlide.targetSlug,
        target_type: promoSlide.targetType,
      },
      { immediate: true },
    );
    const dest =
      promoSlide.targetSlug === 'sports'
        ? '/shop'
        : (() => {
            // No /category/[slug] page yet: open the same category on the Explore page, where
            // the filter lives in the address and survives a reload or a shared link.
            const category = categories.find((item) => item.slug === promoSlide.targetSlug);
            return category ? `/shop?category=${encodeURIComponent(category.id)}` : '/shop';
          })();
    navigateTo(dest);
  }

  function handleCategoryClick(category: Category, index: number) {
    track(
      'category_clicked',
      {
        category_id: category.id,
        category_slug: category.slug,
        position: index,
        source: 'home_grid',
      },
      { immediate: true },
    );
    navigateTo(`/shop?category=${encodeURIComponent(category.id)}`);
  }

  function handleProductClick(
    product: ProductSummary,
    section: 'new_arrivals' | 'popular',
    index: number,
  ) {
    track(
      'product_clicked',
      {
        product_id: product.id,
        product_slug: product.slug,
        section,
        position: index,
        price_label: product.price,
        is_on_sale: Boolean(product.compareAtPrice),
      },
      { immediate: true },
    );
    navigateTo(`/products/${encodeURIComponent(product.slug)}`);
  }

  function handleAddToBag(product: ProductSummary, section: 'new_arrivals' | 'popular') {
    if (product.quickAddable) {
      track('add_to_cart_clicked', {
        product_id: product.id,
        product_slug: product.slug,
        section,
        source: 'home_quick_add_submit',
        variant_id: product.minPriceVariantId ?? undefined,
      });
      void addToCart(product.id, product.minPriceVariantId, 1)
        .then(() => notify(`Added ${product.name} to bag`))
        .catch(() => {});
      return;
    }

    track('add_to_cart_clicked', {
      product_id: product.id,
      product_slug: product.slug,
      section,
      source: 'home_quick_add_open',
    });
    setQuickAddTarget({ product, section });
  }

  return (
    <div className="home-page">
      <SiteHeader
        navItems={NAV_ITEMS}
        activeNav={activeNav}
        bagCount={itemCount}
        onSelectNav={handleSelectNav}
        onOpenBag={openCart}
        onOpenProfile={() => navigateTo('/sign-in')}
        onBrandClick={() => {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      <main className="home-container">
        {/* Hero Carousel */}
        {heroSlide && (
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
                  onClick={handleHeroCta}
                >
                  {heroSlide.ctaLabel}
                </Button>
              </div>

              <div className={`kix-banner-media ${heroSlide.blendImage ? 'kix-tile-blend' : ''}`.trim()}>
                {heroImg && 'src' in heroImg ? (
                  <img {...heroImg} alt={heroSlide.title} />
                ) : (
                  <div className="kix-banner-placeholder" aria-hidden="true" />
                )}
              </div>

              <div className="kix-carousel-dots kix-carousel-dots--hero" role="tablist" aria-label="Hero slides">
                {heroSlides.map((slide, idx) => (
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
        )}

        {/* Shop by Category */}
        <section className="home-section" aria-labelledby="heading-categories">
          <div className="home-section-head">
            <h2 id="heading-categories" className="home-section-title">
              Shop by Category
            </h2>
            <button
              type="button"
              className="home-view-all"
              onClick={() => navigateTo('/shop')}
            >
              View All
            </button>
          </div>

          {categories.length > 0 ? (
            <div className="home-cat-grid">
              {categories.map((category, idx) => (
                <CategoryCard
                  key={category.id}
                  category={category}
                  tileBg={HOME_TILE_BACKGROUNDS[category.slug] ?? HOME_TILE_BACKGROUNDS[category.id] ?? 'var(--tile-sand)'}
                  blendImage={HOME_BLEND_IDS.has(category.id)}
                  onSelect={(cat) => handleCategoryClick(cat, idx)}
                />
              ))}
            </div>
          ) : (
            <p className="kix-empty-state">
              {catalogError
                ? 'Categories are temporarily unavailable right now.'
                : 'No categories are available yet.'}
            </p>
          )}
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
              onClick={() => navigateTo(navHrefs.NEW_ARRIVALS)}
            >
              View All
            </button>
          </div>

          {newArrivals.length > 0 ? (
            <div className="home-arrivals-grid">
              {newArrivals.map((product, idx) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  tileBg={HOME_TILE_BACKGROUNDS[product.slug] ?? HOME_TILE_BACKGROUNDS[product.id] ?? 'var(--tile-sand)'}
                  blendImage={HOME_BLEND_IDS.has(product.id)}
                  tileClassName="kix-product-tile--arrivals"
                  priceLayout="inline"
                  showRating={false}
                  adding={pendingProductId === product.id}
                  onSelect={(item) => handleProductClick(item, 'new_arrivals', idx)}
                  onAddToBag={(item) => handleAddToBag(item, 'new_arrivals')}
                />
              ))}
            </div>
          ) : (
            <p className="kix-empty-state">
              {catalogError
                ? 'New arrivals are temporarily unavailable right now.'
                : 'No new arrivals are available yet.'}
            </p>
          )}
        </section>

        {/* Mid-page Limited Collection Promo Carousel */}
        {promoSlide && (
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
                  onClick={handlePromoCta}
                >
                  {promoSlide.ctaLabel}
                </Button>
              </div>

              <div className={`kix-banner-media ${promoSlide.blendImage ? 'kix-tile-blend' : ''}`.trim()}>
                {promoImg && 'src' in promoImg ? (
                  <img {...promoImg} alt={promoSlide.title} />
                ) : (
                  <div className="kix-banner-placeholder" aria-hidden="true" />
                )}
              </div>

              <div className="kix-carousel-dots kix-carousel-dots--promo" role="tablist" aria-label="Collection slides">
                {promoSlides.map((slide, idx) => (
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
        )}

        {/* Popular Right Now */}
        <section className="home-section" aria-labelledby="heading-popular">
          <div className="home-section-head">
            <h2 id="heading-popular" className="home-section-title">
              Popular Right Now
            </h2>
            <button
              type="button"
              className="home-view-all"
              onClick={() => navigateTo(navHrefs.POPULAR)}
            >
              View All
            </button>
          </div>

          {popularProducts.length > 0 ? (
            <div className="home-popular-grid">
              {popularProducts.map((product, idx) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  tileBg={HOME_TILE_BACKGROUNDS[product.slug] ?? HOME_TILE_BACKGROUNDS[product.id] ?? 'var(--tile-sand)'}
                  blendImage={HOME_BLEND_IDS.has(product.id)}
                  priceLayout="stacked"
                  showRating={false}
                  adding={pendingProductId === product.id}
                  onSelect={(item) => handleProductClick(item, 'popular', idx)}
                  onAddToBag={(item) => handleAddToBag(item, 'popular')}
                />
              ))}
            </div>
          ) : (
            <p className="kix-empty-state">
              {catalogError
                ? 'Popular products are temporarily unavailable right now.'
                : 'No popular products are available yet.'}
            </p>
          )}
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
            navigateTo('/design-system');
            return;
          }
          if (slug === 'men') {
            navigateTo(navHrefs.MEN);
            return;
          }
          if (slug === 'women') {
            navigateTo(navHrefs.WOMEN);
            return;
          }
          if (slug === 'kids') {
            navigateTo(navHrefs.KIDS);
            return;
          }
          if (slug === 'customize' || slug === 'sale') {
            navigateTo('/shop');
            return;
          }
          if (slug === 'orders') {
            navigateTo('/account');
            return;
          }
          notify(`${label} page coming next`);
        }}
        onSubscribe={(email) => notify(`Subscribed ${email} to Kix drop alerts`)}
        onSocialClick={(network) => notify(`Kix ${network} channel`)}
      />

      {quickAddTarget && (
        <QuickAddModal
          product={quickAddTarget.product}
          section={quickAddTarget.section}
          onClose={() => setQuickAddTarget(null)}
          onAdded={(prod) => notify(`Added ${prod.name} to bag`)}
        />
      )}

      <CartPreviewDrawer
        open={cartOpen}
        cart={cart}
        busy={cartBusy}
        error={cartError}
        onClose={closeCart}
        onUpdateQty={(lineItemId, qty) => void updateQuantity(lineItemId, qty).catch(() => {})}
        onRemoveLine={(lineItemId) => void removeLine(lineItemId).catch(() => {})}
        onApplyCoupon={applyCoupon}
        onRemoveCoupon={removeCoupon}
        onSetNote={setNote}
        onCheckout={() => void checkout().catch(() => {})}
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
