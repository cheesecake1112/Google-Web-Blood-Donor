import { APP_DISPLAY_NAME } from '../data/content';
import BrandMark from './BrandMark';

export default function Footer() {
  return (
    <footer>
      <a className="brand" href="#home" aria-label={`${APP_DISPLAY_NAME} home`}>
        <span className="brand-mark">
          <BrandMark />
        </span>
        <span className="brand-text">
          blud bond<span className="brand-dot">.</span>
        </span>
      </a>
      <span>Made with care, for the people who care.</span>
      <span>© 2025 {APP_DISPLAY_NAME} Community</span>
    </footer>
  );
}
