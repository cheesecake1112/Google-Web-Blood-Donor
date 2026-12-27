import { useEffect, useRef } from 'react';
import type { MouseEvent } from 'react';
import BrandMark from './BrandMark';

interface LoginDialogProps {
  isOpen: boolean;
  isSigningIn: boolean;
  errorMessage: string | null;
  showJoinAction: boolean;
  onClose: () => void;
  onGoogleSignIn: () => Promise<void>;
  onOpenDonorForm: () => void;
}

export default function LoginDialog({
  isOpen,
  isSigningIn,
  errorMessage,
  showJoinAction,
  onClose,
  onGoogleSignIn,
  onOpenDonorForm,
}: LoginDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  const handleClose = () => {
    if (isSigningIn) return;
    onClose();
  };

  const handleDialogClick = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target === dialogRef.current) {
      handleClose();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="donor-dialog login-dialog"
      aria-labelledby="loginTitle"
      onClick={handleDialogClick}
      onCancel={(event) => {
        if (isSigningIn) {
          event.preventDefault();
          return;
        }
        onClose();
      }}
    >
      <div className="login-shell">
        <button
          type="button"
          className="close-dialog"
          aria-label="Close login dialog"
          disabled={isSigningIn}
          onClick={handleClose}
        >
          ×
        </button>

        <div className="login-mark">
          <BrandMark />
        </div>

        <h2 id="loginTitle">Welcome back.</h2>
        <p className="login-subtitle">
          Sign in with Google to access your existing <strong>blud bond.</strong> donor profile.
        </p>

        {errorMessage && (
          <div className="login-error" role="alert">
            {errorMessage}
          </div>
        )}

        <button
          type="button"
          className="button button-google-modal"
          id="googleButton"
          disabled={isSigningIn}
          onClick={() => void onGoogleSignIn()}
        >
          <span className="google-g-dark" aria-hidden="true">
            G
          </span>
          <span>{isSigningIn ? 'Checking profile…' : 'Continue with Google'}</span>
        </button>

        {showJoinAction && (
          <button
            type="button"
            className="button login-join-btn"
            disabled={isSigningIn}
            onClick={onOpenDonorForm}
          >
            Join as a donor <span>↗</span>
          </button>
        )}
      </div>
    </dialog>
  );
}
