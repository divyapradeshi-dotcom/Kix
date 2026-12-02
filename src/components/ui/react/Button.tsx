import React from 'react';
import { ChevronRight, Loader2 } from 'lucide-react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline';
  leadingIcon?: React.ReactNode;
  showChevron?: boolean;
  active?: boolean;
  loading?: boolean;
  loadingLabel?: string;
}

/** Shared CTA button primitive styled by global.css `.kix-btn` variants. */
export function Button({
  variant = 'primary',
  leadingIcon,
  showChevron = true,
  active = false,
  loading = false,
  loadingLabel,
  disabled = false,
  type = 'button',
  className = '',
  children,
  ...rest
}: ButtonProps) {
  const classes = [
    'kix-btn',
    `kix-btn--${variant}`,
    active ? 'is-active' : '',
    loading ? 'is-loading' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      type={type}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      <span className="kix-btn-inner">
        {loading ? (
          <Loader2 size={16} strokeWidth={2} className="kix-spin" aria-hidden="true" />
        ) : (
          leadingIcon
        )}
        <span>{loading && loadingLabel ? loadingLabel : children}</span>
      </span>
      {showChevron && !loading && (
        <span className="kix-btn-chevron" aria-hidden="true">
          <ChevronRight size={16} strokeWidth={2} />
        </span>
      )}
    </button>
  );
}
