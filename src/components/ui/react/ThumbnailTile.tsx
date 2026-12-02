import React from 'react';
import type { ThumbnailView } from '../../../data/mock';

export interface ThumbnailTileProps {
  view: ThumbnailView;
  active?: boolean;
  onSelect: (view: ThumbnailView) => void;
}

/** Angle selector thumbnail tile using `.kix-thumb-tile`. */
export function ThumbnailTile({ view, active = false, onSelect }: ThumbnailTileProps) {
  return (
    <button
      type="button"
      className={`kix-thumb-tile ${active ? 'is-active' : ''}`.trim()}
      aria-pressed={active}
      onClick={() => onSelect(view)}
    >
      <div className="kix-thumb-img-wrap">
        <img src={view.image} alt={`${view.label} angle`} loading="lazy" />
      </div>
      <span className="kix-thumb-label">{view.label}</span>
    </button>
  );
}
