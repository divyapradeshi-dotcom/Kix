import React, { useMemo, useState } from 'react';
import { Bookmark, Check, Pipette, RotateCcw, X } from 'lucide-react';
import type { ProductModelData } from '../../wix/storefront/product-model';
import type { SavedDesign } from '../../wix/storefront/saved-designs';
import { Button, ColorDot, Input } from '../ui/react';
import {
  CUSTOM_PALETTE,
  buildCustomSwatchGradient,
  formatZoneLabel,
  normalizeHex,
} from './customizer-utils';

export interface CustomizePanelProps {
  model: ProductModelData;
  baseColorName: string;
  zones: Record<string, string>;
  loggedIn: boolean;
  memberLoading: boolean;
  signInHref: string;
  savedDesigns: SavedDesign[];
  saving: boolean;
  saveStatus: { tone: 'success' | 'error'; message: string } | null;
  onChangeZone: (zone: string, hex: string) => void;
  onReset: () => void;
  onClose: () => void;
  onSave: (designName: string) => Promise<void>;
  onSelectSavedDesign: (design: SavedDesign) => void;
  onBeforeSignIn: () => void;
}

/** Design-system Customize panel for recoloring each 3D shoe zone and saving designs. */
export function CustomizePanel({
  model,
  baseColorName,
  zones,
  loggedIn,
  memberLoading,
  signInHref,
  savedDesigns,
  saving,
  saveStatus,
  onChangeZone,
  onReset,
  onClose,
  onSave,
  onSelectSavedDesign,
  onBeforeSignIn,
}: CustomizePanelProps) {
  const [designName, setDesignName] = useState(`${model.productName || 'Kix'} Custom`);

  const partHintsByZone = useMemo(() => {
    const map = new Map<string, string>();
    for (const zone of model.zones) {
      const labels = [
        ...new Set(
          model.parts
            .filter((part) => part.zone === zone && part.label)
            .map((part) => part.label!.trim()),
        ),
      ];
      if (labels.length > 0) {
        map.set(zone, labels.join(', '));
      }
    }
    return map;
  }, [model.parts, model.zones]);

  const previewGradient = useMemo(
    () => buildCustomSwatchGradient(zones, model.zones),
    [zones, model.zones],
  );

  async function handleSubmitSave(event: React.FormEvent) {
    event.preventDefault();
    if (saving) return;
    await onSave(designName);
  }

  return (
    <section className="kix-customizer" aria-label="Customize 3D shoe colors">
      <div className="kix-customizer-head">
        <div className="kix-customizer-head-left">
          <span
            className="kix-customizer-preview-dot"
            style={{ background: previewGradient }}
            aria-hidden="true"
          />
          <div>
            <h2 className="kix-customizer-title">Customize</h2>
            <p className="kix-customizer-sub">
              {baseColorName ? `Starting from ${baseColorName}` : 'Pick colors for each part'}
            </p>
          </div>
        </div>

        <div className="kix-customizer-head-actions">
          <button
            type="button"
            className="kix-customizer-icon-btn"
            aria-label="Reset to colorway"
            title="Reset to colorway"
            onClick={onReset}
          >
            <RotateCcw size={16} strokeWidth={1.8} aria-hidden="true" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            className="kix-customizer-close"
            aria-label="Close customizer"
            onClick={onClose}
          >
            <X size={18} strokeWidth={1.8} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="kix-customizer-zones">
        {model.zones.map((zone) => {
          const currentHex = normalizeHex(zones[zone], '#111111');
          const hint = partHintsByZone.get(zone);
          const zoneLabel = formatZoneLabel(zone);

          return (
            <div key={zone} className="kix-customizer-zone">
              <div className="kix-customizer-zone-head">
                <div>
                  <span className="kix-customizer-zone-name">{zoneLabel}</span>
                  {hint && <span className="kix-customizer-zone-hint">{hint}</span>}
                </div>
                <span className="kix-customizer-zone-hex">{currentHex}</span>
              </div>

              <div className="kix-customizer-swatches">
                {CUSTOM_PALETTE.map((swatch) => {
                  const active = currentHex === swatch.hex.toUpperCase();
                  return (
                    <ColorDot
                      key={`${zone}-${swatch.hex}`}
                      className="kix-color-dot--sm"
                      color={swatch.hex}
                      label={`${zoneLabel}: ${swatch.name}`}
                      title={swatch.name}
                      active={active}
                      onClick={() => onChangeZone(zone, swatch.hex)}
                    />
                  );
                })}

                <label
                  className="kix-customizer-picker"
                  title={`Custom ${zoneLabel} color`}
                >
                  <input
                    type="color"
                    value={currentHex}
                    aria-label={`Custom ${zoneLabel} color`}
                    onChange={(event) => onChangeZone(zone, event.target.value)}
                  />
                  <Pipette size={14} strokeWidth={1.9} aria-hidden="true" />
                </label>
              </div>
            </div>
          );
        })}
      </div>

      <div className="kix-customizer-save">
        <div className="kix-customizer-save-head">
          <Bookmark size={15} strokeWidth={1.9} aria-hidden="true" />
          <span>Save to your account</span>
        </div>

        {memberLoading ? (
          <p className="kix-customizer-save-copy">Checking sign-in status…</p>
        ) : !loggedIn ? (
          <div className="kix-customizer-signin-box">
            <p className="kix-customizer-save-copy">
              Sign in to save this custom colorway to your Kix account and reopen it later.
            </p>
            <a
              href={signInHref}
              className="kix-btn kix-btn--outline kix-customizer-signin-btn"
              onClick={onBeforeSignIn}
            >
              Sign in to save
            </a>
          </div>
        ) : (
          <form className="kix-customizer-save-form" onSubmit={handleSubmitSave}>
            <div className="kix-customizer-save-row">
              <Input
                type="text"
                aria-label="Design name"
                placeholder="Name your design"
                value={designName}
                maxLength={60}
                disabled={saving}
                onChange={(event) => setDesignName(event.target.value)}
              />
              <Button
                type="submit"
                variant="primary"
                showChevron={false}
                loading={saving}
                loadingLabel="Saving…"
                className="kix-customizer-save-btn"
              >
                Save
              </Button>
            </div>

            {saveStatus && (
              <p
                className={`kix-customizer-save-status ${saveStatus.tone === 'error' ? 'is-error' : 'is-success'}`}
                role={saveStatus.tone === 'error' ? 'alert' : 'status'}
              >
                {saveStatus.tone === 'success' && <Check size={14} strokeWidth={2.2} aria-hidden="true" />}
                <span>{saveStatus.message}</span>
              </p>
            )}

            {savedDesigns.length > 0 && (
              <div className="kix-customizer-saved-list">
                <p className="kix-customizer-saved-label">Saved for this shoe</p>
                <div className="kix-customizer-saved-chips">
                  {savedDesigns.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className="kix-customizer-saved-chip"
                      onClick={() => onSelectSavedDesign(item)}
                    >
                      <span
                        className="kix-customizer-saved-chip-dot"
                        style={{
                          background: buildCustomSwatchGradient(item.zones, model.zones),
                        }}
                        aria-hidden="true"
                      />
                      <span>{item.designName}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </form>
        )}
      </div>

      <div className="kix-customizer-footer">
        <Button
          type="button"
          variant="primary"
          showChevron={false}
          className="kix-customizer-done-btn"
          onClick={onClose}
        >
          Done customizing
        </Button>
      </div>
    </section>
  );
}
