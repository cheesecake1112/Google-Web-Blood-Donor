import type { MouseEvent } from 'react';
import { APP_DISPLAY_NAME } from '../data/content';

interface HeaderProps {
  hasProfile?: boolean;
  onOpenForm: (event?: MouseEvent<HTMLButtonElement>) => void;
}

export default function Header({ hasProfile = false, onOpenForm }: HeaderProps) {
  return (
    <header className="topbar">
      <a className="brand" href="#home" aria-label={`${APP_DISPLAY_NAME} home`}>
        <span className="brand-mark">✳</span> blud bond
        <span className="brand-dot">.</span>
      </a>
      <nav aria-label="Main navigation">
        <a href="#how">How it works</a>
        <a href="#safety">Donor safety</a>
        <a href="#stories">Our impact</a>
      </nav>
      <button type="button" className="button button-small button-outline" onClick={onOpenForm}>
        {hasProfile ? 'My donor profile' : 'Become a donor'} <span>↗</span>
      </button>
    </header>
  );
}
