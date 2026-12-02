import React from 'react';

export interface CategoryPillProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
}

/** Category filter pill primitive using `.kix-pill`. */
export function CategoryPill({
  active = false,
  className = '',
  children,
  ...rest
}: CategoryPillProps) {
  const classes = ['kix-pill', active ? 'is-active' : '', className].filter(Boolean).join(' ');
  return (
    <button type="button" className={classes} aria-pressed={active} {...rest}>
      {children}
    </button>
  );
}
