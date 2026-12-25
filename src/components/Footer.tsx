import { APP_DISPLAY_NAME } from '../data/content';

export default function Footer() {
  return (
    <footer>
      <a className="brand" href="#home">
        <span className="brand-mark">✳</span> blud bond
        <span className="brand-dot">.</span>
      </a>
      <span>Made with care, for the people who care.</span>
      <span>© 2025 {APP_DISPLAY_NAME} Community</span>
    </footer>
  );
}
