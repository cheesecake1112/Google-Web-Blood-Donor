/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import type { MouseEvent } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import type { User } from 'firebase/auth';
import ClosingCta from './components/ClosingCta';
import DonorDialog from './components/DonorDialog';
import ErrorBoundary from './components/ErrorBoundary';
import Footer from './components/Footer';
import Header from './components/Header';
import Hero from './components/Hero';
import HowItWorks from './components/HowItWorks';
import SafetySection from './components/SafetySection';
import StatsStrip from './components/StatsStrip';
import Toast from './components/Toast';
import { fetchOwnedDonorProfile } from './lib/donorStorage';
import { auth, googleProvider } from './lib/firebase';
import type { DonorProfile } from './types/donor';

function BludBondApp() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [savedProfile, setSavedProfile] = useState<DonorProfile | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastVisible, setToastVisible] = useState(false);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    setToastVisible(true);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastVisible(false);
    }, 3800);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (!currentUser) {
        setSavedProfile(null);
      }
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!authReady || !user) return;
    let active = true;

    fetchOwnedDonorProfile(user.uid)
      .then((profile) => {
        if (active) {
          setSavedProfile(profile);
        }
      })
      .catch(() => {
        // Silently ignore if Firestore database or rules haven't been created yet
      });

    return () => {
      active = false;
    };
  }, [authReady, user]);

  const handleOpenForm = (event?: MouseEvent<HTMLAnchorElement | HTMLButtonElement>) => {
    event?.preventDefault();
    setIsDialogOpen(true);
  };

  const performGoogleSignIn = async (): Promise<User | null> => {
    if (isSigningIn) return null;
    setIsSigningIn(true);
    try {
      const credential = await signInWithPopup(auth, googleProvider);
      const firstName = credential.user.displayName?.split(' ')[0];
      showToast(firstName ? `Welcome, ${firstName}! You are signed in.` : 'Signed in with Google.');
      return credential.user;
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return null;
      }
      if (code === 'auth/operation-not-allowed') {
        showToast('Enable Google sign-in in Firebase Console → Authentication → Sign-in method.');
      } else if (code === 'auth/unauthorized-domain') {
        showToast(
          'Add this app domain in Firebase Console → Authentication → Settings → Authorized domains.'
        );
      } else {
        showToast('Google sign-in could not be completed. Please try again.');
      }
      return null;
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setSavedProfile(null);
      showToast('You have signed out.');
    } catch {
      showToast('Could not sign out right now. Please try again.');
    }
  };

  const firstName = user
    ? user.displayName?.split(' ')[0] || user.email?.split('@')[0] || 'Friend'
    : null;

  return (
    <>
      <Header hasProfile={savedProfile !== null} onOpenForm={handleOpenForm} />

      <main id="home">
        <Hero
          userName={firstName}
          hasProfile={savedProfile !== null}
          isSigningIn={isSigningIn}
          onOpenForm={handleOpenForm}
          onGoogleClick={performGoogleSignIn}
          onSignOut={handleSignOut}
        />
        <StatsStrip />
        <HowItWorks onOpenForm={handleOpenForm} />
        <SafetySection onOpenForm={handleOpenForm} />
        <ClosingCta onOpenForm={handleOpenForm} />
      </main>

      <Footer />

      <DonorDialog
        isOpen={isDialogOpen}
        user={user}
        initialProfile={savedProfile}
        onClose={() => setIsDialogOpen(false)}
        onRequestSignIn={performGoogleSignIn}
        onProfileSaved={(profile) => setSavedProfile(profile)}
        onProfileWithdrawn={() => setSavedProfile(null)}
        onToast={showToast}
      />

      <Toast message={toastMessage} visible={toastVisible} />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BludBondApp />
    </ErrorBoundary>
  );
}
