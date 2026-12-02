import React from 'react';

export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'outline' | 'dark';
  activeTone?: 'liked' | 'bookmarked';
}

/** Square-ish icon action button primitive styled by `.kix-icon-btn`. */
export function IconButton({
  variant = 'outline',
  activeTone,
  className = '',
  children,
  ...rest
}: IconButtonProps) {
  const classes = [
    'kix-icon-btn',
    variant === 'dark' ? 'kix-icon-btn--dark' : '',
    activeTone === 'liked' ? 'is-liked' : '',
    activeTone === 'bookmarked' ? 'is-bookmarked' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button type="button" className={classes} {...rest}>
      {children}
    </button>
  );
}
