import React from 'react';
import { Minus, Plus } from 'lucide-react';

export interface QuantityStepperProps {
  value: number;
  min?: number;
  max?: number;
  onChange: (next: number) => void;
  className?: string;
}

/** Accessible quantity stepper using `.kix-stepper`. */
export function QuantityStepper({
  value,
  min = 1,
  max = 99,
  onChange,
  className = '',
}: QuantityStepperProps) {
  return (
    <div className={`kix-stepper ${className}`.trim()} role="group" aria-label="Quantity">
      <button
        type="button"
        className="kix-stepper-btn"
        aria-label="Decrease quantity"
        disabled={value <= min}
        onClick={() => onChange(Math.max(min, value - 1))}
      >
        <Minus size={14} strokeWidth={2} />
      </button>
      <span className="kix-stepper-val" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        className="kix-stepper-btn"
        aria-label="Increase quantity"
        disabled={value >= max}
        onClick={() => onChange(Math.min(max, value + 1))}
      >
        <Plus size={14} strokeWidth={2} />
      </button>
    </div>
  );
}
