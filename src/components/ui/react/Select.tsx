import React from 'react';
import { ChevronDown } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  options: SelectOption[];
  placeholder?: string;
  wrapClassName?: string;
}

/** Styled select dropdown primitive using `.kix-select-wrap`. */
export function Select({
  options,
  placeholder,
  wrapClassName = '',
  className = '',
  ...rest
}: SelectProps) {
  return (
    <div className={`kix-select-wrap ${wrapClassName}`.trim()}>
      <select className={`kix-select ${className}`.trim()} {...rest}>
        {placeholder && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      <span className="kix-select-chevron" aria-hidden="true">
        <ChevronDown size={15} strokeWidth={2} />
      </span>
    </div>
  );
}
