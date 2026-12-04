import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Heart,
  Lock,
  RotateCcw,
  Ruler,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import {
  HOME_FOOTER_COLUMNS,
  HOME_TILE_BACKGROUNDS,
  INITIAL_HOME_CART,
  NAV_ITEMS,
} from '../../data/mock';
import type { NavHrefs } from '../../data/nav';
import { useCart } from '../../hooks/storefront/useCart';
import { useMember } from '../../hooks/members/useMember';
import { useProductDetail } from '../../hooks/storefront/useProductDetail';
import { track } from '../../scripts/analytics';
import type { ProductModelData } from '../../wix/storefront/product-model';
import {
  getSavedDesign,
  listMyDesigns,
  saveDesign,
  type SavedDesign,
} from '../../wix/storefront/saved-designs';
import type { ProductDetail, ProductSummary } from '../../wix/storefront/types';
import { QuickAddModal } from '../home/QuickAddModal';
import {
  Button,
  CartPreviewDrawer,
  ColorDot,
  ProductCard,
  SiteFooter,
  SiteHeader,
  SizeChip,
} from '../ui/react';
import { CustomizePanel } from './CustomizePanel';
import { buildCustomSwatchGradient, buildDesignCode, zonesEqual } from './customizer-utils';
import { ProductGallery } from './ProductGallery';

export interface ProductViewProps {
  product: ProductDetail;
  eyebrow: string;
  summaryHtml: string;
  aboutHtml: string;
  features: string[];
  material: string | null;
  care: string | null;
  extraDetails: { title: string; text: string }[];
  sizeRange: { first: string; last: string } | null;
  related: ProductSummary[];
  relatedViewAllHref: string;
  navHrefs: NavHrefs;
  productModel?: ProductModelData | null;
}

const PERKS = [
  { Icon: Truck, title: 'Shipping', copy: 'Calculated at checkout' },
  { Icon: RotateCcw, title: 'Returns', copy: 'According to our store policy' },
  { Icon: Lock, title: 'Secure Checkout', copy: 'Hosted by Wix' },
] as const;

function resolveModelPreset(model: ProductModelData | null, choiceId: string | null) {
  if (!model) return null;
  if (choiceId) {
    const byId = model.presets.find((p) => p.choiceId === choiceId);
    if (byId) return byId;
  }
  if (model.madeFromColor) {
    const byOrigin = model.presets.find((p) => p.color === model.madeFromColor);
    if (byOrigin) return byOrigin;
  }
  return model.presets[0] ?? null;
}

/** Kix product page: live Wix gallery, variant pickers, cart add, details and recommendations. */
export function ProductView({
  product,
  eyebrow,
  summaryHtml,
  aboutHtml,
  features,
  material,
  care,
  extraDetails,
  sizeRange,
  related,
  relatedViewAllHref,
  navHrefs,
  productModel = null,
}: ProductViewProps) {
  const d = useProductDetail({ initial: product });
  const { member, loggedIn, loading: memberLoading } = useMember();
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

  const [activeNav, setActiveNav] = useState<string>(() =>
    eyebrow.startsWith('Women') ? 'WOMEN' : eyebrow.startsWith('Kids') ? 'KIDS' : 'MEN',
  );
  const [notice, setNotice] = useState<{ text: string; error?: boolean } | null>(null);
  const [quickAddTarget, setQuickAddTarget] = useState<ProductSummary | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [customizing, setCustomizing] = useState(false);
  const [customZones, setCustomZones] = useState<Record<string, string> | null>(null);
  const [customActive, setCustomActive] = useState(false);
  const [activeDesignName, setActiveDesignName] = useState<string | null>(null);
  const [activeDesignId, setActiveDesignId] = useState<string | null>(null);
  const [open3dTrigger, setOpen3dTrigger] = useState(0);
  const [savedDesigns, setSavedDesigns] = useState<SavedDesign[]>([]);
  const [savingDesign, setSavingDesign] = useState(false);
  const [saveStatus, setSaveStatus] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);
  const toastTimer = useRef<number | null>(null);
  const viewed = useRef(false);
  const restoredDesign = useRef(false);

  const cart = liveCart ?? INITIAL_HOME_CART;

  useEffect(() => {
    if (viewed.current) return;
    viewed.current = true;
    track('product_viewed', {
      product_id: product.id,
      product_slug: product.slug,
      price_label: product.price,
      is_on_sale: Boolean(product.compareAtPrice),
    });
  }, [product.id, product.slug, product.price, product.compareAtPrice]);

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!loggedIn || !member?.id || !productModel) {
      setSavedDesigns([]);
      return;
    }
    let cancelled = false;
    void listMyDesigns(member.id, product.id)
      .then((items) => {
        if (!cancelled) setSavedDesigns(items);
      })
      .catch(() => {
        /* ignore background load error */
      });
    return () => {
      cancelled = true;
    };
  }, [loggedIn, member?.id, product.id, productModel]);

  useEffect(() => {
    if (restoredDesign.current || !productModel || typeof window === 'undefined') return;
    restoredDesign.current = true;

    const draftKey = `kix-custom-draft-${product.id}`;
    const params = new URLSearchParams(window.location.search);
    const designId = params.get('design');

    if (designId) {
      void getSavedDesign(designId)
        .then((design) => {
          if (!design || design.productId !== product.id) return;
          if (design.baseColorChoiceId) {
            const colorGroup = product.options.find((o) => o.isColor);
            const hasChoice = colorGroup?.choices.some((c) => c.choiceId === design.baseColorChoiceId);
            if (colorGroup && hasChoice) {
              d.selectOption(colorGroup.id, design.baseColorChoiceId);
            }
          }
          setCustomZones(design.zones);
          setCustomActive(true);
          setActiveDesignName(design.designName);
          setActiveDesignId(design.id);
          setOpen3dTrigger((n) => n + 1);
          track('custom_design_opened', {
            product_id: product.id,
            product_slug: product.slug,
            source: 'account',
          });
        })
        .catch(() => {
          /* ignore missing/unauthorized design */
        });
      return;
    }

    try {
      const rawDraft = window.sessionStorage.getItem(draftKey);
      if (!rawDraft) return;
      window.sessionStorage.removeItem(draftKey);
      const parsed = JSON.parse(rawDraft) as {
        zones?: Record<string, string>;
        baseColorChoiceId?: string;
      };
      if (parsed?.zones && Object.keys(parsed.zones).length > 0) {
        if (parsed.baseColorChoiceId) {
          const colorGroup = product.options.find((o) => o.isColor);
          if (colorGroup?.choices.some((c) => c.choiceId === parsed.baseColorChoiceId)) {
            d.selectOption(colorGroup.id, parsed.baseColorChoiceId);
          }
        }
        setCustomZones(parsed.zones);
        setCustomActive(true);
        setCustomizing(true);
        setOpen3dTrigger((n) => n + 1);
      }
    } catch {
      /* ignore corrupt draft */
    }
  }, [product.id, product.slug, product.options, productModel]);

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

  function chooseOption(groupId: string, choiceId: string) {
    setNotice(null);
    const group = d.optionGroups.find((g) => g.id === groupId);
    if (group?.isColor) {
      setCustomActive(false);
    }
    d.selectOption(groupId, choiceId);
  }

  async function handleAdd() {
    if (!d.canAdd || d.adding) return;
    const designCodeModifier = d.product?.modifiers.find(
      (m) => m.type === 'text' && /design\s*code/i.test(`${m.name} ${m.title} ${m.key}`),
    );
    if (designCodeModifier) {
      if (customActive && customZones) {
        const code = buildDesignCode(
          customZones,
          productModel?.zones,
          activeDesignId,
          designCodeModifier.maxChars ?? 64,
        );
        d.setModifier(designCodeModifier.key, code);
      } else {
        d.setModifier(designCodeModifier.key, '');
      }
    }
    try {
      await d.add();
      track('add_to_cart_clicked', {
        product_id: product.id,
        product_slug: product.slug,
        section: 'product',
        source: 'product_page_submit',
        variant_id: d.variant?.variantId,
      });
      setNotice({ text: 'Added to your bag.' });
      openCart();
    } catch {
      setNotice({ text: "We couldn't add this to your bag. Try again.", error: true });
    }
  }

  function handleRelatedSelect(item: ProductSummary, index: number) {
    track(
      'product_clicked',
      {
        product_id: item.id,
        product_slug: item.slug,
        section: 'related',
        position: index,
        price_label: item.price,
        is_on_sale: Boolean(item.compareAtPrice),
      },
      { immediate: true },
    );
    navigateTo(`/products/${encodeURIComponent(item.slug)}`);
  }

  function handleRelatedAdd(item: ProductSummary) {
    track('add_to_cart_clicked', {
      product_id: item.id,
      product_slug: item.slug,
      section: 'related',
      source: 'related_quick_add_open',
    });
    setQuickAddTarget(item);
  }

  const displayPrice = d.price || product.price;
  const displayCompare = d.compareAtPrice ?? product.compareAtPrice;
  const selectedColorChoice = d.optionGroups.find((group) => group.isColor)?.choices.find((choice) => choice.selected);
  const selectedColor = selectedColorChoice?.name;
  const selectedColorChoiceId = selectedColorChoice?.choiceId ?? null;
  const basePreset = resolveModelPreset(productModel, selectedColorChoiceId);
  const baseColorName = selectedColor ?? (basePreset?.color || productModel?.madeFromColor || '');
  const activeCustomZones = customActive && customZones ? customZones : null;
  const hasCustomDifference = Boolean(
    customZones && (!basePreset || !zonesEqual(customZones, basePreset.zones)),
  );

  function handleToggleCustomize() {
    if (!productModel) return;
    if (customizing) {
      setCustomizing(false);
      return;
    }
    if (!customZones || !customActive) {
      setCustomZones({ ...(basePreset?.zones ?? {}) });
      setActiveDesignName(null);
    }
    setCustomActive(true);
    setCustomizing(true);
    setSaveStatus(null);
    track('customizer_opened', {
      product_id: product.id,
      product_slug: product.slug,
    });
  }

  function handleChangeZone(zone: string, hex: string) {
    setSaveStatus(null);
    setActiveDesignName(null);
    setActiveDesignId(null);
    setCustomActive(true);
    setCustomZones((prev) => ({
      ...(prev ?? basePreset?.zones ?? {}),
      [zone]: hex,
    }));
  }

  function handleResetCustom() {
    setSaveStatus(null);
    setActiveDesignName(null);
    setActiveDesignId(null);
    setCustomZones({ ...(basePreset?.zones ?? {}) });
    setCustomActive(true);
  }

  function handleActivateCustomCircle() {
    if (!customZones) return;
    setCustomActive(true);
    setOpen3dTrigger((n) => n + 1);
  }

  function handleBeforeSignIn() {
    if (!customZones || typeof window === 'undefined') return;
    try {
      window.sessionStorage.setItem(
        `kix-custom-draft-${product.id}`,
        JSON.stringify({
          zones: customZones,
          baseColorChoiceId: selectedColorChoiceId ?? '',
        }),
      );
    } catch {
      /* ignore storage errors */
    }
  }

  async function handleSaveDesign(designName: string) {
    if (!customZones || !loggedIn || !member?.id) return;
    setSavingDesign(true);
    setSaveStatus(null);
    try {
      const saved = await saveDesign({
        productId: product.id,
        productSlug: product.slug,
        productName: product.name,
        designName,
        baseColorChoiceId: selectedColorChoiceId ?? basePreset?.choiceId ?? '',
        baseColorName,
        zones: customZones,
        productImage: d.imageUrl ?? product.gallery[0] ?? '',
      });
      setActiveDesignName(saved.designName);
      setActiveDesignId(saved.id);
      setSavedDesigns((prev) => [saved, ...prev.filter((item) => item.id !== saved.id)]);
      setSaveStatus({ tone: 'success', message: 'Design saved to your account.' });
      notify('Design saved to your account');
      track('custom_design_saved', {
        product_id: product.id,
        product_slug: product.slug,
      });
    } catch (err) {
      setSaveStatus({
        tone: 'error',
        message: err instanceof Error ? err.message : 'Could not save design. Try again.',
      });
    } finally {
      setSavingDesign(false);
    }
  }

  function handleSelectSavedDesign(design: SavedDesign) {
    setSaveStatus(null);
    setCustomZones(design.zones);
    setCustomActive(true);
    setActiveDesignName(design.designName);
    setActiveDesignId(design.id);
    setOpen3dTrigger((n) => n + 1);
    track('custom_design_opened', {
      product_id: product.id,
      product_slug: product.slug,
      source: 'product_panel',
    });
  }

  const returnToPath = `/products/${encodeURIComponent(product.slug)}`;
  const signInHref = `/sign-in?returnTo=${encodeURIComponent(returnToPath)}`;
  const colorway =
    selectedColor ??
    product.options
      .find((option) => option.isColor)
      ?.choices.map((choice) => choice.name)
      .join(' · ') ??
    '';

  const detailRows: { label: string; value: string }[] = [];
  if (colorway) detailRows.push({ label: 'Colorway', value: colorway });
  if (material) detailRows.push({ label: 'Material', value: material });
  if (care) detailRows.push({ label: 'Product Care', value: care });
  for (const item of extraDetails) detailRows.push({ label: item.title, value: item.text });

  const showAbout = aboutHtml.length > 0 || features.length > 0;

  return (
    <div className="product-page">
      <SiteHeader
        navItems={NAV_ITEMS}
        activeNav={activeNav}
        bagCount={itemCount}
        onSelectNav={handleSelectNav}
        onOpenBag={openCart}
        onOpenProfile={() => navigateTo('/sign-in')}
        onBrandClick={() => navigateTo('/')}
      />

      <div className="product-container">
        <main className="product-main">
          <section className="product-top" aria-label={`${product.name} details`}>
            <ProductGallery
              name={product.name}
              productId={product.id}
              productSlug={product.slug}
              gallery={product.gallery}
              imageUrl={d.imageUrl}
              productModel={productModel}
              selectedColorChoiceId={selectedColorChoiceId}
              customZones={activeCustomZones}
              customizing={customizing}
              open3dTrigger={open3dTrigger}
              onToggleCustomize={handleToggleCustomize}
              onModeChange={(nextMode) => {
                if (nextMode === 'photo') setCustomizing(false);
              }}
            />

            <div className="product-buy">
              {customizing && productModel ? (
                <CustomizePanel
                  model={productModel}
                  baseColorName={baseColorName}
                  zones={customZones ?? basePreset?.zones ?? {}}
                  loggedIn={loggedIn}
                  memberLoading={memberLoading}
                  signInHref={signInHref}
                  savedDesigns={savedDesigns}
                  saving={savingDesign}
                  saveStatus={saveStatus}
                  onChangeZone={handleChangeZone}
                  onReset={handleResetCustom}
                  onClose={() => setCustomizing(false)}
                  onSave={handleSaveDesign}
                  onSelectSavedDesign={handleSelectSavedDesign}
                  onBeforeSignIn={handleBeforeSignIn}
                />
              ) : (
                <>
                  {eyebrow && <p className="kix-pdp-eyebrow">{eyebrow}</p>}
                  <h1 className="kix-pdp-title">{product.name}</h1>

                  <div className="kix-pdp-price-row">
                    <span className="kix-pdp-price">{displayPrice}</span>
                    {displayCompare && <span className="kix-pdp-compare">{displayCompare}</span>}
                  </div>

                  {summaryHtml && (
                    <div className="kix-pdp-summary" dangerouslySetInnerHTML={{ __html: summaryHtml }} />
                  )}

                  {d.optionGroups.map((group) => {
                    const selected = group.choices.find((choice) => choice.selected);
                    const legendValue = group.isColor && customActive
                      ? activeDesignName || 'Custom'
                      : selected?.name;

                    return (
                      <fieldset key={group.id} className="kix-pdp-group">
                        <legend className="kix-pdp-legend">
                          {group.name}
                          {legendValue ? (
                            <>
                              : <span>{legendValue}</span>
                            </>
                          ) : null}
                        </legend>

                        {group.isColor ? (
                          <div className="kix-pdp-swatches">
                            {group.choices.map((choice) => {
                              const unavailable = !choice.inStock || !choice.exists;
                              return (
                                <ColorDot
                                  key={choice.choiceId}
                                  className="kix-color-dot--lg"
                                  color={choice.colorCode || '#111111'}
                                  label={unavailable ? `${choice.name} (unavailable)` : choice.name}
                                  title={unavailable ? `${choice.name} (unavailable)` : choice.name}
                                  active={choice.selected && !customActive}
                                  disabled={unavailable}
                                  onClick={() => chooseOption(group.id, choice.choiceId)}
                                />
                              );
                            })}

                            {productModel && customZones && (hasCustomDifference || customActive) && (
                              <button
                                type="button"
                                className={`kix-color-dot kix-color-dot--lg kix-color-dot--custom ${customActive ? 'is-active' : ''}`.trim()}
                                style={{
                                  background: buildCustomSwatchGradient(customZones, productModel.zones),
                                }}
                                aria-label={activeDesignName ? `Custom: ${activeDesignName}` : 'Custom colorway'}
                                title={activeDesignName ? `Custom: ${activeDesignName}` : 'Custom colorway'}
                                aria-pressed={customActive}
                                onClick={handleActivateCustomCircle}
                              />
                            )}
                          </div>
                        ) : (
                          <div className="kix-pdp-sizes">
                            {group.choices.map((choice) => {
                              const unavailable = !choice.inStock || !choice.exists;
                              return (
                                <SizeChip
                                  key={choice.choiceId}
                                  className="kix-size-chip--lg"
                                  active={choice.selected}
                                  disabled={unavailable}
                                  onClick={() => chooseOption(group.id, choice.choiceId)}
                                >
                                  {choice.name}
                                </SizeChip>
                              );
                            })}
                          </div>
                        )}
                      </fieldset>
                    );
                  })}

                  <div className="kix-pdp-actions">
                    <Button
                      variant="primary"
                      className="kix-pdp-add"
                      leadingIcon={<ShoppingBag size={18} strokeWidth={1.9} />}
                      showChevron={false}
                      disabled={d.adding}
                      loading={d.adding}
                      loadingLabel="Adding…"
                      aria-disabled={!d.canAdd || undefined}
                      onClick={() => void handleAdd()}
                    >
                      {d.isPreorder ? 'Pre-order' : 'Add to Cart'}
                    </Button>
                    <button
                      type="button"
                      className="kix-pdp-heart"
                      aria-disabled="true"
                      aria-label="Wishlist coming soon"
                      title="Wishlist coming soon"
                      onClick={(event) => event.preventDefault()}
                    >
                      <Heart size={20} strokeWidth={1.75} aria-hidden="true" />
                    </button>
                  </div>

                  {notice ? (
                    <p className={`kix-pdp-status ${notice.error ? 'is-error' : 'is-success'}`.trim()} role="status">
                      {notice.text}
                    </p>
                  ) : (
                    <>
                      {!d.canAdd && d.blockedReason && <p className="kix-pdp-status">{d.blockedReason}</p>}
                      {d.isPreorder && d.preorderMessage && <p className="kix-pdp-status">{d.preorderMessage}</p>}
                      {d.remaining !== null && d.remaining <= 10 && (
                        <p className="kix-pdp-status">Only {d.remaining} left</p>
                      )}
                    </>
                  )}
                </>
              )}
            </div>
          </section>

          <section className="kix-pdp-perks" aria-label="Store information">
            {PERKS.map(({ Icon, title, copy }) => (
              <div key={title} className="kix-pdp-perk">
                <Icon size={28} strokeWidth={1.5} className="kix-pdp-perk-icon" aria-hidden="true" />
                <div>
                  <p className="kix-pdp-perk-title">{title}</p>
                  <p className="kix-pdp-perk-sub">{copy}</p>
                </div>
              </div>
            ))}
          </section>

          {showAbout && (
            <section className="kix-pdp-section" aria-labelledby="about-heading">
              <h2 id="about-heading">About This Product</h2>
              <div className="kix-pdp-about-grid">
                {aboutHtml ? (
                  <div className="kix-pdp-about-copy" dangerouslySetInnerHTML={{ __html: aboutHtml }} />
                ) : (
                  <div />
                )}
                {features.length > 0 && (
                  <ul className="kix-pdp-features">
                    {features.map((feature) => (
                      <li key={feature}>
                        <Check size={22} strokeWidth={1.6} aria-hidden="true" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          )}

          <section className="kix-pdp-section" aria-labelledby="details-heading">
            <h2 id="details-heading">Product Details</h2>
            <div className="kix-pdp-details-grid">
              <div>
                {detailRows.length > 0 && (
                  <dl className="kix-pdp-spec">
                    {detailRows.map((row) => (
                      <React.Fragment key={row.label}>
                        <dt>{row.label}</dt>
                        <dd>{row.value}</dd>
                      </React.Fragment>
                    ))}
                  </dl>
                )}
              </div>

              <div>
                {sizeRange && (
                  <div className="kix-pdp-info-block">
                    <div className="kix-pdp-info-head">
                      <Ruler size={26} strokeWidth={1.5} aria-hidden="true" />
                      <h3>Fit &amp; Sizing</h3>
                    </div>
                    <p>
                      Available in sizes {sizeRange.first} to {sizeRange.last}.
                    </p>
                  </div>
                )}

                <div className="kix-pdp-info-block">
                  <div className="kix-pdp-info-head">
                    <Truck size={26} strokeWidth={1.5} aria-hidden="true" />
                    <h3>Shipping &amp; Returns</h3>
                  </div>
                  <p>Shipping is calculated at checkout. Returns follow our store policy.</p>
                </div>
              </div>
            </div>
          </section>

          {related.length > 0 && (
            <section className="kix-pdp-section" aria-labelledby="related-heading">
              <div className="kix-pdp-section-head">
                <h2 id="related-heading">You Might Also Like</h2>
                <a className="kix-pdp-view-all" href={relatedViewAllHref}>
                  View All
                </a>
              </div>
              <div className="kix-pdp-related-grid">
                {related.map((item, index) => (
                  <ProductCard
                    key={item.id}
                    product={item}
                    variant="wide"
                    showRating={false}
                    tileBg={HOME_TILE_BACKGROUNDS[item.slug]}
                    onSelect={() => handleRelatedSelect(item, index)}
                    onAddToBag={() => handleRelatedAdd(item)}
                  />
                ))}
              </div>
            </section>
          )}
        </main>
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
          section="related"
          onClose={() => setQuickAddTarget(null)}
          onAdded={(item) => notify(`Added ${item.name} to bag`)}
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
