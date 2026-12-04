import React, { useEffect, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import {
  HOME_FOOTER_COLUMNS,
  HOME_TILE_BACKGROUNDS,
  INITIAL_HOME_CART,
  NAV_ITEMS,
} from '../../data/mock';
import { useCart } from '../../hooks/storefront/useCart';
import { useShop } from '../../hooks/storefront/useShop';
import { track } from '../../scripts/analytics';
import type { Category, Facet, PriceRange, ProductSummary } from '../../wix/storefront/types';
import type { NavHrefs } from '../../data/nav';
import { QuickAddModal } from '../home/QuickAddModal';
import {
  Button,
  CartPreviewDrawer,
  Input,
  ProductCard,
  SiteFooter,
  SiteHeader,
} from '../ui/react';
import { ShopFilters } from './ShopFilters';

export interface ShopViewProps {
  categories: Category[];
  initialProducts: ProductSummary[];
  initialFacets: Facet[];
  initialPriceRange: PriceRange | null;
  sportsId: string | null;
  navHrefs: NavHrefs;
  catalogError?: boolean;
}

const SKELETON_COUNT = 6;

/** Kix Explore (/shop): live Wix category rail, price/color filters, scoped search and product grid. */
export function ShopView({
  categories,
  initialProducts,
  initialFacets,
  initialPriceRange,
  sportsId,
  navHrefs,
  catalogError = false,
}: ShopViewProps) {
  const shop = useShop({
    initialProducts,
    initialCategories: categories.length ? categories : undefined,
    initialCategoryId: sportsId,
    initialFacets,
    initialPriceRange,
    pageSize: 24,
  });

  const {
    cart: liveCart,
    itemCount,
    busy: cartBusy,
    error: cartError,
    open: cartOpen,
    openCart,
    closeCart,
    updateQuantity,
    removeLine,
    applyCoupon,
    removeCoupon,
    setNote,
    checkout,
  } = useCart();

  const [activeNav, setActiveNav] = useState<string>('CUSTOMIZE');
  const [searchDraft, setSearchDraft] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [quickAddTarget, setQuickAddTarget] = useState<ProductSummary | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  const cart = liveCart ?? INITIAL_HOME_CART;
  const sportCategories = shop.categories.filter((category) => category.parentId === sportsId);
  const activeCategory = sportCategories.find((category) => category.id === shop.activeCategoryId) ?? null;
  const products = shop.products;
  // Wix countProducts counts the structured filter but not the free-text search, so a search
  // result count comes from the page itself.
  const searchActive = Boolean(shop.filters.search?.trim());
  const resultCount = searchActive
    ? products?.length ?? 0
    : shop.total ?? products?.length ?? initialProducts.length;
  const showError = Boolean(shop.error) || (catalogError && !products?.length);
  const heading = showError
    ? 'SNEAKERS'
    : `${resultCount} ${activeCategory ? `${activeCategory.name.toUpperCase()} ` : ''}SNEAKER${resultCount === 1 ? '' : 'S'}`;
  const hasFilterControls =
    shop.priceRange !== null || shop.facets.some((facet) => facet.isColor && facet.choices.length > 0);
  const showSkeleton = products === null && !showError;
  const showEmpty = !showError && !showSkeleton && !shop.loading && products?.length === 0;

  useEffect(() => {
    setSearchDraft(shop.filters.search ?? '');
  }, [shop.filters.search]);

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, []);

  function notify(message: string) {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }

  function navigateTo(path: string) {
    window.location.href = path;
  }

  function handleSelectNav(item: string) {
    setActiveNav(item);
    if (item === 'CUSTOMIZE') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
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
    if (item === 'MEMBERSHIP') {
      navigateTo('/account');
    }
  }

  function handleCategoryClick(category: Category, index: number) {
    // "All sneakers" is the Sports scope (the page's initial category), not the whole catalog.
    const next = shop.activeCategoryId === category.id ? sportsId : category.id;
    track(
      'category_clicked',
      {
        category_id: category.id,
        category_slug: category.slug,
        position: index,
        source: 'shop_rail',
      },
      { immediate: true },
    );
    shop.setActiveCategoryId(next);
    setFiltersOpen(false);
  }

  function handleProductClick(product: ProductSummary, index: number) {
    track(
      'product_clicked',
      {
        product_id: product.id,
        product_slug: product.slug,
        section: 'shop',
        position: index,
        price_label: product.price,
        is_on_sale: Boolean(product.compareAtPrice),
      },
      { immediate: true },
    );
    navigateTo(`/products/${encodeURIComponent(product.slug)}`);
  }

  function handleAddToBag(product: ProductSummary) {
    track('add_to_cart_clicked', {
      product_id: product.id,
      product_slug: product.slug,
      section: 'shop',
      source: 'shop_quick_add_open',
    });
    setQuickAddTarget(product);
  }

  function handleSearchSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = searchDraft.trim();
    shop.setFilters({ ...shop.filters, search: value || undefined });
  }

  function handlePriceChange(min: number, max: number) {
    const next = { ...shop.filters };
    if (shop.priceRange && min <= shop.priceRange.min && max >= shop.priceRange.max) {
      delete next.minPrice;
      delete next.maxPrice;
    } else {
      next.minPrice = min;
      next.maxPrice = max;
    }
    shop.setFilters(next);
  }

  function clearFilters() {
    shop.clearFilters();
    setSearchDraft('');
  }

  const showRail = sportCategories.length > 0;

  return (
    <div className="shop-page">
      <SiteHeader
        navItems={NAV_ITEMS}
        activeNav={activeNav}
        bagCount={itemCount}
        onSelectNav={handleSelectNav}
        onOpenBag={openCart}
        onOpenProfile={() => navigateTo('/sign-in')}
        onBrandClick={() => navigateTo('/')}
      />

      <div className="shop-container">
        <div className="shop-layout">
          <aside className="shop-rail" aria-label="Sneaker categories and filters">
            <h2 className="shop-rail-title">SNEAKER&apos;S</h2>

            {showRail && (
              <nav className="shop-category-list" aria-label="Sneaker categories">
                {sportCategories.map((category, index) => {
                  const isActive = shop.activeCategoryId === category.id;
                  return (
                    <button
                      key={category.id}
                      type="button"
                      className={`shop-category ${isActive ? 'is-active' : ''}`.trim()}
                      aria-pressed={isActive}
                      onClick={() => handleCategoryClick(category, index)}
                    >
                      <span>{category.name.toUpperCase()}</span>
                      {typeof category.productCount === 'number' && (
                        <span className="shop-category-count">({category.productCount})</span>
                      )}
                    </button>
                  );
                })}
              </nav>
            )}

            {hasFilterControls && (
              <>
                <button
                  type="button"
                  className="shop-filter-toggle"
                  aria-expanded={filtersOpen}
                  onClick={() => setFiltersOpen((open) => !open)}
                >
                  <span>{filtersOpen ? 'HIDE FILTERS' : 'FILTERS'}</span>
                  {shop.hasActiveFilters && <span className="shop-filter-dot" aria-hidden="true" />}
                </button>

                <ShopFilters
                  className={filtersOpen ? 'is-open' : ''}
                  facets={shop.facets}
                  priceRange={shop.priceRange}
                  filters={shop.filters}
                  selectedChoiceIds={shop.selectedChoiceIds}
                  hasActiveFilters={shop.hasActiveFilters}
                  onPriceChange={handlePriceChange}
                  onToggleChoice={shop.toggleChoice}
                  onClear={clearFilters}
                />
              </>
            )}
          </aside>

          <main className="shop-main">
            <div className="shop-main-head">
              <h1 className="shop-title">{heading}</h1>
              <form className="shop-search" role="search" onSubmit={handleSearchSubmit}>
                <Input
                  type="search"
                  value={searchDraft}
                  placeholder="SEARCH"
                  aria-label="Search sneakers"
                  wrapClassName="shop-search-field"
                  onChange={(event) => setSearchDraft(event.target.value)}
                  trailingAction={
                    <button type="submit" className="shop-search-btn" aria-label="Search">
                      <Search size={18} strokeWidth={2} aria-hidden="true" />
                    </button>
                  }
                />
              </form>
            </div>

            {showError ? (
              <div className="shop-state" role="alert">
                <p className="shop-state-title">We couldn&apos;t load the sneakers.</p>
                <p className="shop-state-copy">Check your connection and try again.</p>
                <Button
                  variant="primary"
                  showChevron={false}
                  onClick={() => (sportsId ? shop.retry() : window.location.reload())}
                >
                  Retry
                </Button>
              </div>
            ) : (
              <>
                <div
                  className={`shop-grid ${shop.loading ? 'is-loading' : ''}`.trim()}
                  aria-busy={shop.loading || undefined}
                >
                  {showSkeleton
                    ? Array.from({ length: SKELETON_COUNT }, (_, index) => (
                        <div key={index} className="shop-skeleton" aria-hidden="true">
                          <div className="shop-skeleton-tile" />
                          <div className="shop-skeleton-line" />
                        </div>
                      ))
                    : products?.map((product, index) => (
                        <ProductCard
                          key={product.id}
                          product={product}
                          priceLayout="inline"
                          showRating={false}
                          tileBg={HOME_TILE_BACKGROUNDS[product.slug]}
                          onSelect={() => handleProductClick(product, index)}
                          onAddToBag={() => handleAddToBag(product)}
                        />
                      ))}
                </div>

                {showEmpty && (
                  <div className="shop-state shop-state--empty">
                    <p className="shop-state-title">No sneakers match these filters.</p>
                    <p className="shop-state-copy">Try another color, a wider price range or a different search.</p>
                    <Button variant="secondary" showChevron={false} onClick={clearFilters}>
                      Clear filters
                    </Button>
                  </div>
                )}

                {shop.hasMore && (
                  <div className="shop-more">
                    <Button
                      variant="secondary"
                      showChevron={false}
                      loading={shop.loadingMore}
                      loadingLabel="Loading…"
                      onClick={() => void shop.loadMore()}
                    >
                      Load more
                    </Button>
                  </div>
                )}
              </>
            )}
          </main>
        </div>
      </div>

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
          product={quickAddTarget}
          section="shop"
          onClose={() => setQuickAddTarget(null)}
          onAdded={(product) => notify(`Added ${product.name} to bag`)}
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
