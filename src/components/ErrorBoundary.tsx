import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import { APP_DISPLAY_NAME } from '../data/content';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export default class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = { hasError: false };

  public static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <main className="error-fallback">
          <div className="eyebrow">Something went sideways</div>
          <h2>
            We hit a tiny <em>hiccup.</em>
          </h2>
          <p>
            Please refresh the page to continue. If this keeps happening, sign out and back in to
            reconnect your donor profile.
          </p>
          <button
            type="button"
            className="button button-primary"
            onClick={() => window.location.reload()}
          >
            Reload {APP_DISPLAY_NAME} <span>↗</span>
          </button>
        </main>
      );
    }

    return this.props.children;
  }
}
