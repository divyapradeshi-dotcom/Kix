import React, { useEffect, useState } from 'react';

export interface RangeSliderProps {
  /** Lower bound of the scale (the catalog's cheapest price). */
  min: number;
  /** Upper bound of the scale (the catalog's dearest price). */
  max: number;
  /** Selected low value. */
  valueMin: number;
  /** Selected high value. */
  valueMax: number;
  step?: number;
  minLabel: string;
  maxLabel: string;
  onChange: (valueMin: number, valueMax: number) => void;
  className?: string;
}

/**
 * Two-handle price slider built from native range inputs (keyboard accessible).
 * Thumbs move while dragging; the committed change fires when the thumb is released
 * (pointer up, key up or blur), so a drag never issues a request per step.
 */
export function RangeSlider({
  min,
  max,
  valueMin,
  valueMax,
  step = 1,
  minLabel,
  maxLabel,
  onChange,
  className = '',
}: RangeSliderProps) {
  const [lo, setLo] = useState(valueMin);
  const [hi, setHi] = useState(valueMax);

  useEffect(() => setLo(valueMin), [valueMin]);
  useEffect(() => setHi(valueMax), [valueMax]);

  const span = max - min || 1;
  const loPct = ((lo - min) / span) * 100;
  const hiPct = ((hi - min) / span) * 100;

  function commit(nextLo: number, nextHi: number) {
    if (nextLo !== valueMin || nextHi !== valueMax) onChange(nextLo, nextHi);
  }

  return (
    <div className={`kix-range ${className}`.trim()}>
      <div className="kix-range-scale" aria-hidden="true">
        <span>{minLabel}</span>
        <span>{maxLabel}</span>
      </div>
      <div
        className="kix-range-control"
        style={{ '--range-lo': `${loPct}%`, '--range-hi': `${hiPct}%` } as React.CSSProperties}
      >
        <span className="kix-range-track" aria-hidden="true" />
        <span className="kix-range-fill" aria-hidden="true" />
        <input
          type="range"
          className="kix-range-input"
          min={min}
          max={max}
          step={step}
          value={lo}
          aria-label={`Minimum price, ${minLabel}`}
          onChange={(e) => setLo(Math.min(Number(e.target.value), hi))}
          onPointerUp={() => commit(Math.min(lo, hi), hi)}
          onKeyUp={() => commit(Math.min(lo, hi), hi)}
          onBlur={() => commit(Math.min(lo, hi), hi)}
        />
        <input
          type="range"
          className="kix-range-input"
          min={min}
          max={max}
          step={step}
          value={hi}
          aria-label={`Maximum price, ${maxLabel}`}
          onChange={(e) => setHi(Math.max(Number(e.target.value), lo))}
          onPointerUp={() => commit(lo, Math.max(hi, lo))}
          onKeyUp={() => commit(lo, Math.max(hi, lo))}
          onBlur={() => commit(lo, Math.max(hi, lo))}
        />
      </div>
    </div>
  );
}
