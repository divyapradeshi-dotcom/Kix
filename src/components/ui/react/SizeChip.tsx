import React from 'react';

export interface SizeChipProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
}

/** Shoe size selection button using `.kix-size-chip`. */
export function SizeChip({
  active = false,
  className = '',
  children,
  ...rest
}: SizeChipProps) {
  return (
    <button
      type="button"
      className={`kix-size-chip ${active ? 'is-active' : ''} ${className}`.trim()}
      aria-pressed={active}
      {...rest}
    >
      {children}
    </button>
  );
}
