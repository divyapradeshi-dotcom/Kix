import React from 'react';

interface BrandMarkProps {
  className?: string;
}

/** Letade KIX brand logo mark. */
export function BrandMark({ className = '' }: BrandMarkProps) {
  return (
    <span
      className={`kix-brand-mark ${className}`.trim()}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        userSelect: 'none',
      }}
    >
      <img
        src="/images/letade-kix-logo.png"
        alt="letade KIX"
        width={86}
        height={38}
        style={{
          height: '38px',
          width: 'auto',
          display: 'block',
          objectFit: 'contain',
        }}
      />
    </span>
  );
}
