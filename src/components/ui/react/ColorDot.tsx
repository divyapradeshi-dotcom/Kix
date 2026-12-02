import React from 'react';

export interface ColorDotProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  color: string;
  label: string;
  active?: boolean;
}

/** Variant color dot selector using `.kix-color-dot`. */
export function ColorDot({
  color,
  label,
  active = false,
  className = '',
  ...rest
}: ColorDotProps) {
  return (
    <button
      type="button"
      className={`kix-color-dot ${active ? 'is-active' : ''} ${className}`.trim()}
      style={{ '--swatch-color': color } as React.CSSProperties}
      aria-label={label}
      aria-pressed={active}
      {...rest}
    />
  );
}
