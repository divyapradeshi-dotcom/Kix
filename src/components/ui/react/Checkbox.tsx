import React, { useId } from 'react';
import { Check } from 'lucide-react';

export interface CheckboxProps {
  id?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  invalid?: boolean;
  disabled?: boolean;
  ariaLabel?: string;
  label: React.ReactNode;
  trailingContent?: React.ReactNode;
}

/** Accessible square checkbox primitive styled via `.kix-checkbox-*` tokens. */
export function Checkbox({
  id,
  checked,
  onChange,
  invalid = false,
  disabled = false,
  ariaLabel,
  label,
  trailingContent,
}: CheckboxProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  return (
    <div className="kix-checkbox-wrap">
      <label className="kix-checkbox-control" htmlFor={inputId}>
        <input
          id={inputId}
          type="checkbox"
          className="kix-checkbox-input"
          checked={checked}
          disabled={disabled}
          aria-label={ariaLabel}
          aria-invalid={invalid || undefined}
          onChange={(e) => onChange(e.target.checked)}
        />
        <span className={`kix-checkbox-box ${invalid ? 'is-invalid' : ''}`.trim()} aria-hidden="true">
          {checked && <Check size={12} strokeWidth={2.8} />}
        </span>
      </label>
      <div className="kix-checkbox-text">
        <label htmlFor={inputId} className="kix-checkbox-text-label">
          {label}
        </label>
        {trailingContent}
      </div>
    </div>
  );
}
