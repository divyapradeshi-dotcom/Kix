import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, LogOut, Menu, ShoppingBag, User, UserRound, X } from 'lucide-react';
import { useMember } from '../../../hooks/members/useMember';
import { BrandMark } from './BrandMark';

export interface SiteHeaderProps {
  navItems: readonly string[];
  activeNav: string;
  bagCount: number;
  onSelectNav: (item: string) => void;
  onOpenBag: () => void;
  onOpenProfile: () => void;
  onBrandClick?: () => void;
}

/** Sticky storefront header built from BrandMark, `.kix-nav-link`, live member menu, and mobile drawer. */
export function SiteHeader({
  navItems,
  activeNav,
  bagCount,
  onSelectNav,
  onOpenBag,
  onOpenProfile,
  onBrandClick,
}: SiteHeaderProps) {
  const { member, loggedIn, loading, logout } = useMember();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!accountOpen) return;

    function handlePointerDown(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setAccountOpen(false);
      }
    }

    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [accountOpen]);

  const initial = (member?.displayName ?? 'M').trim().slice(0, 1).toUpperCase() || 'M';
  const displayName = member?.displayName ?? 'My account';

  return (
    <header className="kix-site-header">
      <div className="kix-site-header-inner">
        <a
          href="/"
          aria-label="Kix Home"
          onClick={(e) => {
            if (onBrandClick) {
              e.preventDefault();
              onBrandClick();
            }
          }}
        >
          <BrandMark />
        </a>

        <nav className="kix-nav-links" aria-label="Primary navigation">
          {navItems.map((item) => (
            <button
              key={item}
              type="button"
              className={`kix-nav-link ${activeNav === item ? 'is-active' : ''}`.trim()}
              onClick={() => onSelectNav(item)}
            >
              {item}
            </button>
          ))}
        </nav>

        <div className="kix-header-actions">
          <button
            type="button"
            className="kix-header-icon-btn"
            aria-label={`Shopping bag (${bagCount} items)`}
            onClick={onOpenBag}
          >
            <ShoppingBag size={19} strokeWidth={1.75} />
            {bagCount > 0 && <span className="ds-bag-badge">{bagCount}</span>}
          </button>

          {loading ? (
            <span className="kix-header-skeleton" aria-hidden="true" />
          ) : loggedIn ? (
            <div className="kix-account-menu" ref={menuRef}>
              <button
                type="button"
                className="kix-account-trigger"
                aria-label="Account menu"
                aria-haspopup="menu"
                aria-expanded={accountOpen}
                onClick={() => setAccountOpen((prev) => !prev)}
              >
                {member?.photoUrl ? (
                  <img src={member.photoUrl} alt="" className="kix-account-avatar" />
                ) : (
                  <span className="kix-account-avatar" aria-hidden="true">
                    {initial}
                  </span>
                )}
                <span className="kix-account-name">{displayName}</span>
                <ChevronDown size={14} strokeWidth={2} className="kix-account-chevron" aria-hidden="true" />
              </button>

              {accountOpen && (
                <div className="kix-account-dropdown" role="menu" aria-label="Member account">
                  <div className="kix-account-dropdown-head">
                    <span className="kix-account-dropdown-title">{displayName}</span>
                    {member?.loginEmail && (
                      <span className="kix-account-dropdown-email">{member.loginEmail}</span>
                    )}
                  </div>
                  <a
                    href="/account"
                    role="menuitem"
                    className="kix-account-menu-item"
                    onClick={() => setAccountOpen(false)}
                  >
                    <UserRound size={15} strokeWidth={1.8} aria-hidden="true" />
                    <span>My account</span>
                  </a>
                  <button
                    type="button"
                    role="menuitem"
                    className="kix-account-menu-item kix-account-menu-item--danger"
                    onClick={() => {
                      setAccountOpen(false);
                      void logout('/', { location: 'header' });
                    }}
                  >
                    <LogOut size={15} strokeWidth={1.8} aria-hidden="true" />
                    <span>Sign out</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              className="kix-header-icon-btn"
              aria-label="Sign in"
              onClick={onOpenProfile}
            >
              <User size={19} strokeWidth={1.75} />
            </button>
          )}

          <button
            type="button"
            className="kix-header-icon-btn kix-header-menu-btn"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? <X size={20} strokeWidth={1.75} /> : <Menu size={20} strokeWidth={1.75} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav className="kix-mobile-drawer" aria-label="Mobile navigation">
          {navItems.map((item) => (
            <button
              key={item}
              type="button"
              className={`kix-mobile-nav-link ${activeNav === item ? 'is-active' : ''}`.trim()}
              onClick={() => {
                onSelectNav(item);
                setMobileOpen(false);
              }}
            >
              {item}
            </button>
          ))}
        </nav>
      )}
    </header>
  );
}
