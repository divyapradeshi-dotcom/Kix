import React, { Component, Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Image as ImageIcon, Maximize, Palette, Rotate3d, X } from 'lucide-react';
import { capture3dError, track, type ThreeDErrorStage } from '../../scripts/analytics';
import { imgAttrs, mediaKey } from '../../wix/media';
import type { ProductModelData } from '../../wix/storefront/product-model';

const LazyProduct3DViewer = import.meta.env.SSR
  ? null
  : lazy(() => import('./Product3DViewer'));

export interface ProductGalleryProps {
  name: string;
  productId: string;
  productSlug: string;
  gallery: string[];
  /** The image linked to the current color choice; wins over the gallery until a photo is picked. */
  imageUrl: string | null;
  productModel?: ProductModelData | null;
  selectedColorChoiceId?: string | null;
  customZones?: Record<string, string> | null;
  customizing?: boolean;
  open3dTrigger?: number;
  onToggleCustomize?: () => void;
  onModeChange?: (mode: 'photo' | '3d') => void;
}

type ImgProps = React.ImgHTMLAttributes<HTMLImageElement>;

function picture(value: string, sizes: string): ImgProps {
  const attrs = imgAttrs(value, sizes);
  return 'src' in attrs ? (attrs as ImgProps) : {};
}

class Viewer3DErrorBoundary extends Component<
  { onError: (error: Error, stage: ThreeDErrorStage) => void; children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    this.props.onError(error, 'render');
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

/** Kix PDP gallery: thumbnail rail, square main frame, arrows, full-screen lightbox and R3F 3D viewer. */
export function ProductGallery({
  name,
  productId,
  productSlug,
  gallery,
  imageUrl,
  productModel = null,
  selectedColorChoiceId = null,
  customZones = null,
  customizing = false,
  open3dTrigger = 0,
  onToggleCustomize,
  onModeChange,
}: ProductGalleryProps) {
  const photos = useMemo(() => {
    const list = gallery.length ? gallery : imageUrl ? [imageUrl] : [];
    return [...new Set(list.filter(Boolean))];
  }, [gallery, imageUrl]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [override, setOverride] = useState<string | null>(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [mode, setMode] = useState<'photo' | '3d'>('photo');
  const [viewerLoading, setViewerLoading] = useState(false);
  const [viewerFailed, setViewerFailed] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  // Reset 3D state when navigating to a different product.
  useEffect(() => {
    setMode('photo');
    setViewerLoading(false);
    setViewerFailed(false);
  }, [productId]);

  // A color pick always wins over a manually shown photo. When its image is already in the
  // gallery, also move the rail marker so the arrows continue from the same place.
  useEffect(() => {
    if (!imageUrl) return;
    setOverride(null);
    const match = photos.findIndex((photo) => mediaKey(photo) === mediaKey(imageUrl));
    if (match >= 0) setActiveIndex(match);
  }, [imageUrl, photos]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (lightboxOpen && !dialog.open) dialog.showModal();
    if (!lightboxOpen && dialog.open) dialog.close();
  }, [lightboxOpen]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [lightboxOpen]);

  const canUse3d = Boolean(productModel?.modelUrl) && !viewerFailed;
  const is3d = mode === '3d' && canUse3d;

  useEffect(() => {
    onModeChange?.(is3d ? '3d' : 'photo');
  }, [is3d, onModeChange]);

  useEffect(() => {
    if (open3dTrigger > 0 && canUse3d && mode !== '3d') {
      setViewerLoading(true);
      setMode('3d');
    }
  }, [open3dTrigger, canUse3d]);

  const mainSrc = override ?? imageUrl ?? photos[activeIndex] ?? '';
  const activeKey = mainSrc ? mediaKey(mainSrc) : '';
  const photoNumber = photos.length ? Math.min(activeIndex + 1, photos.length) : 1;
  const alt = photos.length ? `${name}, photo ${photoNumber} of ${photos.length}` : name;

  const handle3dLoaded = useCallback(() => {
    setViewerLoading(false);
  }, []);

  const handle3dError = useCallback(
    (error: unknown, stage: ThreeDErrorStage) => {
      console.error('[3D viewer]', stage, error);
      capture3dError(error, {
        product_id: productId,
        product_slug: productSlug,
        stage,
      });
      setViewerFailed(true);
      setViewerLoading(false);
      setMode('photo');
    },
    [productId, productSlug],
  );

  function showPhoto(index: number) {
    const next = photos[index];
    if (!next) return;
    setMode('photo');
    setActiveIndex(index);
    setOverride(next);
  }

  function stepPhoto(delta: number) {
    if (photos.length < 2) return;
    showPhoto((activeIndex + delta + photos.length) % photos.length);
  }

  function open3d(source: 'pill' | 'thumbnail') {
    if (!canUse3d) return;
    if (mode !== '3d') {
      setViewerLoading(true);
      setMode('3d');
      track('3d_view_opened', {
        product_id: productId,
        product_slug: productSlug,
        source,
      });
    }
  }

  function toggle3dFromPill() {
    if (!canUse3d) return;
    if (is3d) {
      setMode('photo');
    } else {
      open3d('pill');
    }
  }

  return (
    <>
      <div className="kix-pdp-rail" aria-label={`${name} views`}>
        {photos.map((photo, index) => {
          const active = !is3d && mediaKey(photo) === activeKey;
          return (
            <button
              key={photo}
              type="button"
              className={`kix-pdp-thumb ${active ? 'is-active' : ''}`.trim()}
              aria-pressed={active}
              aria-label={`Show photo ${index + 1} of ${photos.length}`}
              onClick={() => showPhoto(index)}
            >
              <img {...picture(photo, '116px')} alt="" />
            </button>
          );
        })}

        <button
          type="button"
          className={`kix-pdp-thumb kix-pdp-thumb--3d ${is3d ? 'is-active' : ''}`.trim()}
          aria-pressed={is3d}
          aria-disabled={!canUse3d || undefined}
          aria-label={
            viewerFailed
              ? '3D view unavailable'
              : canUse3d
                ? 'View shoe in 3D'
                : '3D view, coming soon'
          }
          title={viewerFailed ? '3D view unavailable' : canUse3d ? 'View in 3D' : '3D view coming soon'}
          onClick={() => open3d('thumbnail')}
        >
          <Rotate3d size={24} strokeWidth={1.5} aria-hidden="true" />
          <span>3D View</span>
        </button>
      </div>

      <div className="kix-pdp-frame">
        {is3d && productModel && LazyProduct3DViewer ? (
          <div className="kix-pdp-3d-stage" aria-label={`${name} interactive 3D model`}>
            <Viewer3DErrorBoundary onError={handle3dError}>
              <Suspense fallback={null}>
                <LazyProduct3DViewer
                  model={productModel}
                  selectedColorChoiceId={selectedColorChoiceId}
                  customZones={customZones}
                  onLoaded={handle3dLoaded}
                  onError={handle3dError}
                />
              </Suspense>
            </Viewer3DErrorBoundary>
            {viewerLoading && (
              <div className="kix-pdp-3d-loading" role="status" aria-live="polite">
                Loading 3D model…
              </div>
            )}
          </div>
        ) : mainSrc ? (
          <img {...picture(mainSrc, '(min-width: 1024px) 680px, 100vw')} loading="eager" alt={alt} />
        ) : (
          <div className="kix-pdp-frame-placeholder" aria-hidden="true" />
        )}

        {!is3d && photos.length > 1 && (
          <>
            <button
              type="button"
              className="kix-pdp-arrow kix-pdp-arrow--prev"
              aria-label="Previous photo"
              onClick={() => stepPhoto(-1)}
            >
              <ChevronLeft size={22} strokeWidth={1.8} />
            </button>
            <button
              type="button"
              className="kix-pdp-arrow kix-pdp-arrow--next"
              aria-label="Next photo"
              onClick={() => stepPhoto(1)}
            >
              <ChevronRight size={22} strokeWidth={1.8} />
            </button>
          </>
        )}

        {!is3d && mainSrc && (
          <button
            type="button"
            className="kix-pdp-expand"
            aria-label={`Open ${name} photo`}
            onClick={() => setLightboxOpen(true)}
          >
            <Maximize size={18} strokeWidth={1.8} />
          </button>
        )}

        {viewerFailed && !is3d && (
          <div className="kix-pdp-3d-fallback" role="status" aria-live="polite">
            3D view unavailable — showing photos
          </div>
        )}

        <div className="kix-pdp-3d-bar">
          <button
            type="button"
            className={`kix-pdp-3d-pill ${is3d ? 'is-active' : ''}`.trim()}
            aria-pressed={is3d}
            aria-disabled={!canUse3d || undefined}
            aria-label={
              viewerFailed
                ? '3D view unavailable'
                : !canUse3d
                  ? '3D view, coming soon'
                  : is3d
                    ? 'Show product photos'
                    : 'Open 3D view'
            }
            title={viewerFailed ? '3D view unavailable' : canUse3d ? (is3d ? 'Show photos' : 'Open 3D view') : '3D view coming soon'}
            onClick={toggle3dFromPill}
          >
            {is3d ? (
              <>
                <ImageIcon size={18} strokeWidth={1.8} aria-hidden="true" />
                <span>Photos</span>
              </>
            ) : (
              <>
                <Rotate3d size={18} strokeWidth={1.8} aria-hidden="true" />
                <span>3D</span>
              </>
            )}
          </button>

          {is3d && productModel && productModel.zones.length > 0 && onToggleCustomize && (
            <button
              type="button"
              className={`kix-pdp-3d-pill kix-pdp-3d-pill--customize ${customizing ? 'is-active' : ''}`.trim()}
              aria-pressed={customizing}
              onClick={onToggleCustomize}
            >
              <Palette size={18} strokeWidth={1.8} aria-hidden="true" />
              <span>{customizing ? 'Done' : 'Customize'}</span>
            </button>
          )}
        </div>
      </div>

      <dialog
        ref={dialogRef}
        className="kix-pdp-lightbox"
        aria-label={`${name} photo`}
        onClose={() => setLightboxOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) setLightboxOpen(false);
        }}
      >
        <button
          type="button"
          className="kix-pdp-lightbox-close"
          aria-label="Close photo"
          onClick={() => setLightboxOpen(false)}
        >
          <X size={22} strokeWidth={1.8} />
        </button>
        {mainSrc && <img {...picture(mainSrc, '90vw')} loading="eager" alt={alt} />}
      </dialog>
    </>
  );
}
