import type { MouseEvent } from 'react';
import { APP_DISPLAY_NAME } from '../data/content';
import BrandMark from './BrandMark';

interface HeaderProps {
  hasProfile?: boolean;
  isSignedIn?: boolean;
  isSigningIn?: boolean;
  currentPage?: 'home' | 'dashboard';
  onNavigate?: (page: 'home' | 'dashboard') => void;
  onLoginClick: () => void;
  onSignOut: () => void;
  onOpenForm: (event?: MouseEvent<HTMLButtonElement>) => void;
}

export default function Header({
  hasProfile = false,
  isSignedIn = false,
  isSigningIn = false,
  currentPage = 'home',
  onNavigate,
  onLoginClick,
  onSignOut,
  onOpenForm,
}: HeaderProps) {
  const handleHomeClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (currentPage === 'dashboard' && onNavigate) {
      event.preventDefault();
      onNavigate('home');
    }
  };

  return (
    <header className="topbar">
      <a
        className="brand"
        href="#home"
        aria-label={`${APP_DISPLAY_NAME} home`}
        onClick={handleHomeClick}
      >
        <span className="brand-mark">
          <BrandMark />
        </span>
        <span className="brand-text">
          blud bond<span className="brand-dot">.</span>
        </span>
      </a>
      <nav aria-label="Main navigation">
        {currentPage === 'dashboard' ? (
          <>
            <a
              href="#home"
              onClick={(e) => {
                e.preventDefault();
                onNavigate?.('home');
              }}
            >
              Home
            </a>
            <a href="#/dashboard" className="nav-active">
              Dashboard
            </a>
          </>
        ) : (
          <>
            <a href="#how">How it works</a>
            <a href="#safety">Donor safety</a>
            <a href="#stories">Our impact</a>
            {isSignedIn && (
              <a
                href="#/dashboard"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate?.('dashboard');
                }}
              >
                Dashboard
              </a>
            )}
          </>
        )}
      </nav>
      <div className="topbar-actions">
        <button
          type="button"
          className="button button-small button-outline button-login"
          disabled={isSigningIn}
          onClick={isSignedIn ? onSignOut : onLoginClick}
        >
          {isSigningIn ? 'Signing in…' : isSignedIn ? 'Log out' : 'Login'}
        </button>
        <button type="button" className="button button-small button-outline" onClick={onOpenForm}>
          {hasProfile ? 'My donor profile' : 'Join as a donor'} <span>↗</span>
        </button>
      </div>
    </header>
  );
}
