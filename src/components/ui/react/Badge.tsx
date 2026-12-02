import React from 'react';

export type BadgeVariant =
  | 'new-release'
  | 'discount'
  | 'bestseller'
  | 'limited'
  | 'in-stock'
  | 'customizable'
  | 'card-flag';

export interface BadgeProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant: BadgeVariant;
  selected?: boolean;
}

/** Status, promo, and product flag badge primitive using `.kix-badge`. */
export function Badge({
  variant,
  selected = false,
  className = '',
  children,
  onClick,
  ...rest
}: BadgeProps) {
  const classes = [
    'kix-badge',
    `kix-badge--${variant}`,
    selected ? 'is-selected' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  if (!onClick) {
    return <span className={classes}>{children}</span>;
  }

  return (
    <button type="button" className={classes} onClick={onClick} {...rest}>
      {children}
    </button>
  );
}
