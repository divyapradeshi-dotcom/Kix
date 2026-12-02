import React from 'react';

interface BrandMarkProps {
  className?: string;
}

/** Placeholder geometric Kix wordmark until a final brand vector asset is provided. */
export function BrandMark({ className = '' }: BrandMarkProps) {
  return (
    <span
      className={`kix-brand-mark ${className}`.trim()}
      aria-label="Kix"
      data-placeholder="brand-mark"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        fontWeight: 900,
        fontSize: '18px',
        letterSpacing: '-0.06em',
        lineHeight: 1,
        color: 'var(--color-black)',
        userSelect: 'none',
      }}
    >
      <svg width="24" height="16" viewBox="0 0 24 16" fill="none" aria-hidden="true">
        <path d="M2 14L8.5 2H13L7.2 14H2Z" fill="currentColor" />
        <path d="M10.5 8.2L17.5 2H22.5L14.2 8.8L20.5 14H15.2L10.5 8.2Z" fill="var(--color-primary)" />
      </svg>
      <span>KIX</span>
    </span>
  );
}
