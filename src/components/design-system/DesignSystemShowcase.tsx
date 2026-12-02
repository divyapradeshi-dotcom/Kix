import React, { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Eye,
  EyeOff,
  Gift,
  Heart,
  LayoutGrid,
  Lock,
  Menu,
  Minus,
  Plus,
  RotateCcw,
  Search,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
  User,
  X,
} from 'lucide-react';
import {
  BADGE_ITEMS,
  BRAND_COLORS,
  BREADCRUMB_ITEMS,
  CATEGORY_PILLS,
  NAV_ITEMS,
  PRODUCT_CARDS,
  SELECTOR_COLORS,
  SELECTOR_SIZES,
  THUMBNAIL_VIEWS,
  TYPE_SCALE,
  type ProductCardDto,
} from '../../data/mock';
import {
  Badge,
  BrandMark,
  Button,
  CategoryPill,
  ColorDot,
  IconButton,
  Input,
  ProductCard,
  QuantityStepper,
  Select,
  SizeChip,
  ThumbnailTile,
} from '../ui/react';

const ICON_ITEMS = [
  { id: 'search', name: 'Search', Icon: Search },
  { id: 'user', name: 'User', Icon: User },
  { id: 'bag', name: 'ShoppingBag', Icon: ShoppingBag },
  { id: 'heart', name: 'Heart', Icon: Heart },
  { id: 'menu', name: 'Menu', Icon: Menu },
  { id: 'grid', name: 'LayoutGrid', Icon: LayoutGrid },
  { id: 'chevron-left', name: 'ChevronLeft', Icon: ChevronLeft },
  { id: 'chevron-right', name: 'ChevronRight', Icon: ChevronRight },
  { id: 'chevron-up', name: 'ChevronUp', Icon: ChevronUp },
  { id: 'chevron-down', name: 'ChevronDown', Icon: ChevronDown },
  { id: 'plus', name: 'Plus', Icon: Plus },
  { id: 'minus', name: 'Minus', Icon: Minus },
  { id: 'close', name: 'X', Icon: X },
  { id: 'share', name: 'Share2', Icon: Share2 },
  { id: 'lock', name: 'Lock', Icon: Lock },
  { id: 'truck', name: 'Truck', Icon: Truck },
  { id: 'shield', name: 'ShieldCheck', Icon: ShieldCheck },
  { id: 'reset', name: 'RotateCcw', Icon: RotateCcw },
  { id: 'gift', name: 'Gift', Icon: Gift },
  { id: 'star', name: 'Star', Icon: Star },
] as const;

const BUTTON_STATES = [
  { id: 'default', label: 'Default', className: 'kix-state-btn--default', disabled: false },
  { id: 'hover', label: 'Hover', className: 'kix-state-btn--hover', disabled: false },
  { id: 'pressed', label: 'Pressed', className: 'kix-state-btn--pressed', disabled: false },
  { id: 'disabled', label: 'Disabled', className: 'kix-state-btn--disabled', disabled: true },
] as const;

export function DesignSystemShowcase() {
  const [copiedColorId, setCopiedColorId] = useState<string | null>(null);
  const [activeTypeId, setActiveTypeId] = useState<string>('h3');
  const [liked, setLiked] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);
  const [designSaved, setDesignSaved] = useState(false);
  const [activeBtnState, setActiveBtnState] = useState<string>('default');

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSize, setSelectedSize] = useState<string>('8');
  const [quantity, setQuantity] = useState<number>(1);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [activeNav, setActiveNav] = useState<string>('MEN');
  const [activeCrumb, setActiveCrumb] = useState<number>(3);
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [cartOpen, setCartOpen] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const [lastAddedName, setLastAddedName] = useState<string | null>(null);

  const [selectedProductId, setSelectedProductId] = useState<string>(PRODUCT_CARDS[0].id);
  const [activeThumbId, setActiveThumbId] = useState<string>('side');
  const [activeColorId, setActiveColorId] = useState<string>('red');
  const [selectedBadgeId, setSelectedBadgeId] = useState<string | null>(null);
  const [selectedIconId, setSelectedIconId] = useState<string | null>(null);

  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  function notify(message: string) {
    setToast(message);
    if (toastTimer.current) {
      window.clearTimeout(toastTimer.current);
    }
    toastTimer.current = window.setTimeout(() => setToast(null), 2400);
  }

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, []);

  function copyText(text: string, message: string) {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    notify(message);
  }

  function addProductToCart(product: ProductCardDto, count = 1) {
    setCartCount((prev) => prev + count);
    setLastAddedName(product.name);
    notify(`Added ${count} × ${product.name} (Size ${selectedSize}) to bag`);
  }

  const selectedProduct =
    PRODUCT_CARDS.find((item) => item.id === selectedProductId) ?? PRODUCT_CARDS[0];

  const normalizedSearch = searchQuery.trim().toLowerCase();
  const emailValid = email.length === 0 || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const sizeOptions = SELECTOR_SIZES.map((sz) => ({ value: sz, label: `Size ${sz}` }));

  return (
    <main className="ds-canvas">
      {/* Row 1: Brand Colors, Typography, Buttons, Input Fields */}
      <div className="ds-row-top">
        {/* 1. Brand Colors */}
        <section className="kix-panel" aria-labelledby="ds-colors-heading">
          <h2 id="ds-colors-heading" className="kix-panel-title">
            Brand Colors
          </h2>
          <p className="kix-panel-sub">Core palette and semantic colors used across the app.</p>
          <div className="ds-swatch-grid">
            {BRAND_COLORS.map((swatch) => (
              <button
                key={swatch.id}
                type="button"
                className={`ds-swatch-btn ${copiedColorId === swatch.id ? 'is-copied' : ''}`.trim()}
                onClick={() => {
                  setCopiedColorId(swatch.id);
                  copyText(swatch.hex, `Copied ${swatch.name} (${swatch.hex})`);
                }}
              >
                <span
                  className="ds-swatch-circle"
                  style={{ '--swatch-hex': swatch.hex } as React.CSSProperties}
                />
                <span className="ds-swatch-name">{swatch.name}</span>
                <span className="ds-swatch-hex">{swatch.hex}</span>
              </button>
            ))}
          </div>
        </section>

        {/* 2. Typography */}
        <section className="kix-panel" aria-labelledby="ds-type-heading">
          <h2 id="ds-type-heading" className="kix-panel-title">
            Typography
          </h2>
          <p className="kix-panel-sub">Clean, bold and minimal type scale.</p>
          <div className="ds-type-top">
            <div>
              <div className="ds-type-aa">Aa</div>
              <div className="ds-type-family">Helvetica Now</div>
            </div>
            <div className="ds-type-scale">
              {TYPE_SCALE.map((row) => (
                <button
                  key={row.id}
                  type="button"
                  className={`ds-type-scale-row ${activeTypeId === row.id ? 'is-active' : ''}`.trim()}
                  onClick={() => {
                    setActiveTypeId(row.id);
                    notify(`${row.label} · ${row.spec} (${row.cssVar})`);
                  }}
                >
                  <strong>{row.label}</strong>
                  <span>{row.spec}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="ds-type-specimen">
            <div className="ds-type-kicker">New Release</div>
            <div className="ds-type-product">Kix Apex 1 Retro</div>
            <div className="ds-type-tagline">Timeless style. Reimagined for today.</div>
            <p className="ds-type-body">
              A modern classic with heritage details and premium materials.
            </p>
          </div>
        </section>

        {/* 3. Buttons */}
        <section className="kix-panel" aria-labelledby="ds-buttons-heading">
          <h2 id="ds-buttons-heading" className="kix-panel-title">
            Buttons
          </h2>
          <p className="kix-panel-sub">Primary, secondary and icon buttons.</p>
          <div className="ds-btn-stack">
            <Button
              variant="primary"
              leadingIcon={<ShoppingBag size={15} strokeWidth={2} />}
              onClick={() => addProductToCart(selectedProduct, quantity)}
            >
              Add to Cart
            </Button>

            <Button
              variant="secondary"
              onClick={() => notify(`Exploring ${activeCategory} collection`)}
            >
              Shop Now
            </Button>

            <div className="ds-icon-btn-row">
              <IconButton
                aria-label="Toggle wishlist"
                aria-pressed={liked}
                activeTone={liked ? 'liked' : undefined}
                onClick={() => {
                  const next = !liked;
                  setLiked(next);
                  notify(next ? 'Added to wishlist' : 'Removed from wishlist');
                }}
              >
                <Heart size={18} strokeWidth={1.8} fill={liked ? 'currentColor' : 'none'} />
              </IconButton>

              <IconButton
                aria-label="Share product"
                onClick={() =>
                  copyText(
                    typeof window !== 'undefined' ? window.location.href : 'https://kix.store',
                    'Share link copied to clipboard'
                  )
                }
              >
                <Share2 size={18} strokeWidth={1.8} />
              </IconButton>

              <IconButton
                aria-label="Bookmark design"
                aria-pressed={bookmarked}
                activeTone={bookmarked ? 'bookmarked' : undefined}
                onClick={() => {
                  const next = !bookmarked;
                  setBookmarked(next);
                  notify(next ? 'Bookmarked look' : 'Bookmark removed');
                }}
              >
                <Bookmark size={18} strokeWidth={1.8} fill={bookmarked ? 'currentColor' : 'none'} />
              </IconButton>

              <IconButton
                variant="dark"
                aria-label="Quick add to bag"
                onClick={() => addProductToCart(selectedProduct, 1)}
              >
                <ShoppingBag size={18} strokeWidth={1.8} />
              </IconButton>
            </div>

            <div className="ds-state-row" role="group" aria-label="Button state tokens">
              {BUTTON_STATES.map((state) => (
                <button
                  key={state.id}
                  type="button"
                  disabled={state.disabled}
                  className={`kix-state-btn ${state.className} ${
                    activeBtnState === state.id ? 'is-selected' : ''
                  }`.trim()}
                  onClick={() => {
                    setActiveBtnState(state.id);
                    notify(`Button state: ${state.label}`);
                  }}
                >
                  {state.label}
                </button>
              ))}
            </div>

            <Button
              variant="outline"
              active={designSaved}
              leadingIcon={
                <Bookmark size={15} strokeWidth={2} fill={designSaved ? 'currentColor' : 'none'} />
              }
              onClick={() => {
                const next = !designSaved;
                setDesignSaved(next);
                notify(next ? 'Custom design saved' : 'Custom design unsaved');
              }}
            >
              {designSaved ? 'Design Saved' : 'Save Design'}
            </Button>
          </div>
        </section>

        {/* 4. Input Fields */}
        <section className="kix-panel" aria-labelledby="ds-inputs-heading">
          <h2 id="ds-inputs-heading" className="kix-panel-title">
            Input Fields
          </h2>
          <p className="kix-panel-sub">Form elements and dropdowns.</p>
          <div className="ds-inputs-stack">
            <Input
              type="search"
              placeholder="Search products..."
              aria-label="Search products"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              leadingIcon={<Search size={16} strokeWidth={1.8} />}
              trailingAction={
                searchQuery ? (
                  <button
                    type="button"
                    className="kix-input-action"
                    aria-label="Clear search"
                    onClick={() => setSearchQuery('')}
                  >
                    <X size={14} strokeWidth={2} />
                  </button>
                ) : null
              }
            />

            <div className="ds-input-split">
              <Select
                aria-label="Select shoe size"
                value={selectedSize}
                options={sizeOptions}
                onChange={(e) => {
                  setSelectedSize(e.target.value);
                  notify(`Selected size US ${e.target.value}`);
                }}
              />
              <QuantityStepper
                value={quantity}
                onChange={(next) => {
                  setQuantity(next);
                  notify(`Quantity set to ${next}`);
                }}
              />
            </div>

            <Input
              type="email"
              placeholder="Email address"
              aria-label="Email address"
              value={email}
              invalid={!emailValid}
              onChange={(e) => setEmail(e.target.value)}
            />
            {!emailValid && <p className="ds-input-hint is-error">Enter a valid email address.</p>}

            <Input
              type={showPassword ? 'text' : 'password'}
              placeholder="Password"
              aria-label="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              trailingAction={
                <button
                  type="button"
                  className="kix-input-action"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? <EyeOff size={16} strokeWidth={1.8} /> : <Eye size={16} strokeWidth={1.8} />}
                </button>
              }
            />
          </div>
        </section>
      </div>

      {/* Row 2: Navigation & Product Card Variations */}
      <div className="ds-row-mid">
        {/* 5. Navigation */}
        <section className="kix-panel" aria-labelledby="ds-nav-heading">
          <h2 id="ds-nav-heading" className="kix-panel-title">
            Navigation
          </h2>
          <p className="kix-panel-sub">Header, category navigation and footer style.</p>
          <div className="ds-nav-stack">
            <header className="kix-navbar">
              <BrandMark />
              <nav className="kix-nav-links" aria-label="Primary navigation">
                {NAV_ITEMS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    className={`kix-nav-link ${activeNav === item ? 'is-active' : ''}`.trim()}
                    onClick={() => {
                      setActiveNav(item);
                      notify(`Section: ${item}`);
                    }}
                  >
                    {item}
                  </button>
                ))}
              </nav>
              <div className="ds-nav-actions">
                <button
                  type="button"
                  className="ds-nav-icon-btn"
                  aria-label="Toggle bag summary"
                  aria-expanded={cartOpen}
                  onClick={() => setCartOpen((prev) => !prev)}
                >
                  <ShoppingBag size={18} strokeWidth={1.8} />
                  {cartCount > 0 && <span className="ds-bag-badge">{cartCount}</span>}
                </button>
                <button
                  type="button"
                  className="ds-nav-icon-btn"
                  aria-label="Member account"
                  onClick={() => notify('Member account sign-in ready')}
                >
                  <User size={18} strokeWidth={1.8} />
                </button>
              </div>
            </header>

            {cartOpen && (
              <div className="ds-cart-drawer">
                <span>
                  {cartCount === 0
                    ? 'Your bag is empty. Click any product bag icon to add.'
                    : `${cartCount} item${cartCount > 1 ? 's' : ''} in bag · Last: ${lastAddedName}`}
                </span>
                {cartCount > 0 && (
                  <button
                    type="button"
                    className="kix-pill"
                    style={{ height: '26px', padding: '0 10px', fontSize: '11px' }}
                    onClick={() => {
                      setCartCount(0);
                      setLastAddedName(null);
                      notify('Bag cleared');
                    }}
                  >
                    Clear
                  </button>
                )}
              </div>
            )}

            <nav className="kix-breadcrumb" aria-label="Breadcrumb">
              {BREADCRUMB_ITEMS.map((crumb, idx) => (
                <React.Fragment key={crumb}>
                  {idx > 0 && <span aria-hidden="true">/</span>}
                  <button
                    type="button"
                    className={`kix-crumb-btn ${activeCrumb === idx ? 'is-current' : ''}`.trim()}
                    onClick={() => {
                      setActiveCrumb(idx);
                      notify(`Breadcrumb: ${crumb}`);
                    }}
                  >
                    {crumb}
                  </button>
                </React.Fragment>
              ))}
            </nav>

            <div className="ds-pills-row" role="group" aria-label="Shoe categories">
              {CATEGORY_PILLS.map((cat) => (
                <CategoryPill
                  key={cat}
                  active={activeCategory === cat}
                  onClick={() => {
                    setActiveCategory(cat);
                    notify(`Filter: ${cat}`);
                  }}
                >
                  {cat}
                </CategoryPill>
              ))}
            </div>
          </div>
        </section>

        {/* 6. Product Card Variations */}
        <section className="kix-panel" aria-labelledby="ds-products-heading">
          <h2 id="ds-products-heading" className="kix-panel-title">
            Product Card Variations
          </h2>
          <p className="kix-panel-sub">Different styles used across the app for variety.</p>
          <div className="ds-products-grid">
            {PRODUCT_CARDS.map((product) => {
              const matchesSearch =
                !normalizedSearch || product.name.toLowerCase().includes(normalizedSearch);
              const matchesCategory =
                activeCategory === 'All' || product.category === activeCategory;
              const dimmed = !matchesSearch || !matchesCategory;

              return (
                <div
                  key={product.id}
                  style={{
                    opacity: dimmed ? 0.38 : 1,
                    transition: 'opacity var(--transition-fast)',
                  }}
                >
                  <ProductCard
                    product={product}
                    selected={selectedProductId === product.id}
                    onSelect={(item) => {
                      setSelectedProductId(item.id);
                      notify(`Selected ${item.name} ($${item.price})`);
                    }}
                    onAddToBag={(item) => addProductToCart(item, 1)}
                  />
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Row 3: Thumbnails, Selectors, Badges, Icons */}
      <div className="ds-row-bot">
        {/* 7. Thumbnails */}
        <section className="kix-panel" aria-labelledby="ds-thumbs-heading">
          <h2 id="ds-thumbs-heading" className="kix-panel-title">
            Thumbnails
          </h2>
          <p className="kix-panel-sub">Product image thumbnails and view selector.</p>
          <div className="ds-thumbs-grid">
            {THUMBNAIL_VIEWS.map((view) => (
              <ThumbnailTile
                key={view.id}
                view={view}
                active={activeThumbId === view.id}
                onSelect={(picked) => {
                  setActiveThumbId(picked.id);
                  notify(`View switched to ${picked.label}`);
                }}
              />
            ))}
          </div>
        </section>

        {/* 8. Selectors */}
        <section className="kix-panel" aria-labelledby="ds-selectors-heading">
          <h2 id="ds-selectors-heading" className="kix-panel-title">
            Selectors
          </h2>
          <p className="kix-panel-sub">Color, size and variant selection.</p>
          <div className="ds-color-row" role="group" aria-label="Color options">
            {SELECTOR_COLORS.map((swatch) => (
              <ColorDot
                key={swatch.id}
                color={swatch.hex}
                label={swatch.name}
                active={activeColorId === swatch.id}
                onClick={() => {
                  setActiveColorId(swatch.id);
                  notify(`Color: ${swatch.name}`);
                }}
              />
            ))}
          </div>
          <h3 className="ds-selector-label">Size</h3>
          <div className="ds-size-grid" role="group" aria-label="Size grid">
            {SELECTOR_SIZES.map((sz) => (
              <SizeChip
                key={sz}
                active={selectedSize === sz}
                onClick={() => {
                  setSelectedSize(sz);
                  notify(`Size US ${sz} selected`);
                }}
              >
                {sz}
              </SizeChip>
            ))}
          </div>
        </section>

        {/* 9. Badges */}
        <section className="kix-panel" aria-labelledby="ds-badges-heading">
          <h2 id="ds-badges-heading" className="kix-panel-title">
            Badges
          </h2>
          <p className="kix-panel-sub">Product, sale and status badges.</p>
          <div className="ds-badges-grid">
            {BADGE_ITEMS.map((badge) => (
              <Badge
                key={badge.id}
                variant={badge.variant}
                selected={selectedBadgeId === badge.id}
                onClick={() => {
                  setSelectedBadgeId(badge.id);
                  notify(`Badge: ${badge.label} (.kix-badge--${badge.variant})`);
                }}
              >
                {badge.label}
              </Badge>
            ))}
          </div>
        </section>

        {/* 10. Icons */}
        <section className="kix-panel" aria-labelledby="ds-icons-heading">
          <h2 id="ds-icons-heading" className="kix-panel-title">
            Icons
          </h2>
          <p className="kix-panel-sub">Minimal line icons (24px)</p>
          <div className="ds-icons-grid" role="group" aria-label="24px icon set">
            {ICON_ITEMS.map(({ id, name, Icon }) => (
              <button
                key={id}
                type="button"
                className={`ds-icon-cell ${selectedIconId === id ? 'is-selected' : ''}`.trim()}
                aria-label={name}
                title={name}
                onClick={() => {
                  setSelectedIconId(id);
                  copyText(`<${name} size={24} />`, `Copied <${name} size={24} />`);
                }}
              >
                <Icon size={24} strokeWidth={1.65} />
              </button>
            ))}
          </div>
        </section>
      </div>

      {toast && (
        <div className="ds-toast" role="status" aria-live="polite">
          <span className="ds-toast-dot" aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}
    </main>
  );
}
