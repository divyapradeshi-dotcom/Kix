import React, { useState } from 'react';
import { ArrowRight, Camera, Globe, Play, Share2 } from 'lucide-react';
import type { FooterColumn } from '../../../data/mock';
import { BrandMark } from './BrandMark';
import { IconButton } from './IconButton';
import { Input } from './Input';

export interface SiteFooterProps {
  columns: FooterColumn[];
  onLinkClick: (label: string, slug: string) => void;
  onSubscribe: (email: string) => void;
  onSocialClick: (network: string) => void;
}

const SOCIAL_ITEMS = [
  { id: 'instagram', label: 'Instagram', Icon: Camera },
  { id: 'social', label: 'Community', Icon: Share2 },
  { id: 'video', label: 'Video', Icon: Play },
  { id: 'web', label: 'Global', Icon: Globe },
] as const;

/** Storefront footer composed from BrandMark, link columns, newsletter Input, and IconButtons. */
export function SiteFooter({
  columns,
  onLinkClick,
  onSubscribe,
  onSocialClick,
}: SiteFooterProps) {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'error' | 'success'>('idle');

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = email.trim();
    const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
    if (!valid) {
      setStatus('error');
      return;
    }
    setStatus('success');
    onSubscribe(trimmed);
    setEmail('');
  }

  return (
    <footer className="kix-site-footer">
      <div className="home-footer-inner">
        <div>
          <BrandMark />
          <p className="kix-footer-copy">© 2026 Kix. All rights reserved.</p>
        </div>

        {columns.map((col) => (
          <div key={col.title}>
            <h3 className="kix-footer-heading">{col.title}</h3>
            <ul className="kix-footer-links">
              {col.links.map((link) => (
                <li key={link.slug}>
                  <button
                    type="button"
                    className="kix-footer-link"
                    onClick={() => onLinkClick(link.label, link.slug)}
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}

        <div>
          <h3 className="kix-footer-heading">Join Our Newsletter</h3>
          <p className="kix-benefit-sub">Be the first to know about new releases.</p>
          <form className="kix-newsletter-row" onSubmit={handleSubmit} noValidate>
            <Input
              type="email"
              value={email}
              placeholder="Email address"
              aria-label="Email address"
              invalid={status === 'error'}
              onChange={(e) => {
                setEmail(e.target.value);
                if (status !== 'idle') setStatus('idle');
              }}
            />
            <IconButton
              type="submit"
              variant="dark"
              className="kix-newsletter-submit"
              aria-label="Subscribe to newsletter"
            >
              <ArrowRight size={16} strokeWidth={2} />
            </IconButton>
          </form>
          {status === 'error' && (
            <p className="ds-input-hint is-error" style={{ marginTop: '6px' }}>
              Enter a valid email address.
            </p>
          )}
          {status === 'success' && (
            <p className="ds-input-hint is-valid" style={{ marginTop: '6px' }}>
              Subscribed to Kix drop alerts.
            </p>
          )}

          <div className="kix-social-row">
            {SOCIAL_ITEMS.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                className="kix-social-btn"
                aria-label={`Kix on ${label}`}
                onClick={() => onSocialClick(label)}
              >
                <Icon size={16} strokeWidth={1.75} />
              </button>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
