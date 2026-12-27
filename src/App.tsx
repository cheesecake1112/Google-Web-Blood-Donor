/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import type { MouseEvent } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import type { User } from 'firebase/auth';
import ClosingCta from './components/ClosingCta';
import DashboardPage from './components/DashboardPage';
import DonorDialog from './components/DonorDialog';
import ErrorBoundary from './components/ErrorBoundary';
import Footer from './components/Footer';
import Header from './components/Header';
import Hero from './components/Hero';
import HowItWorks from './components/HowItWorks';
import LoginDialog from './components/LoginDialog';
import SafetySection from './components/SafetySection';
import StatsStrip from './components/StatsStrip';
import Toast from './components/Toast';
import { fetchOwnedDonorProfile } from './lib/donorStorage';
import { auth, googleProvider } from './lib/firebase';
import type { DonorProfile } from './types/donor';

function getAuthErrorMessage(error: unknown): string | null {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return null;
  }
  if (code === 'auth/operation-not-allowed') {
    return 'Enable Google sign-in in Firebase Console → Authentication → Sign-in method.';
  }
  if (code === 'auth/unauthorized-domain') {
    return 'Add this app domain in Firebase Console → Authentication → Settings → Authorized domains.';
  }
  return 'Google sign-in could not be completed. Please try again.';
}

function BludBondApp() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [savedProfile, setSavedProfile] = useState<DonorProfile | null>(null);
  const [currentPage, setCurrentPage] = useState<'home' | 'dashboard'>(() =>
    window.location.hash === '#/dashboard' ? 'dashboard' : 'home'
  );
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginNeedsProfile, setLoginNeedsProfile] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastVisible, setToastVisible] = useState(false);
  const toastTimerRef = useRef<number | null>(null);
  const savedProfileRef = useRef<DonorProfile | null>(null);
  const loginCheckActiveRef = useRef(false);

  useEffect(() => {
    savedProfileRef.current = savedProfile;
  }, [savedProfile]);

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

  const navigateTo = useCallback((page: 'home' | 'dashboard') => {
    setCurrentPage(page);
    if (page === 'dashboard') {
      if (window.location.hash !== '#/dashboard') {
        window.location.hash = '#/dashboard';
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (window.location.hash === '#/dashboard') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      if (window.location.hash === '#/dashboard') {
        setCurrentPage('dashboard');
      } else {
        setCurrentPage('home');
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (!currentUser) {
        setSavedProfile(null);
        savedProfileRef.current = null;
        setCurrentPage((prev) => (prev === 'dashboard' ? 'home' : prev));
        if (window.location.hash === '#/dashboard') {
          window.history.replaceState(null, '', window.location.pathname + window.location.search);
        }
      }
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!authReady || !user || loginCheckActiveRef.current) return;
    let active = true;

    fetchOwnedDonorProfile(user.uid)
      .then((profile) => {
        if (!active) return;
        setSavedProfile(profile);
        savedProfileRef.current = profile;
        if (!profile && !isDialogOpen) {
          // Do not allow staying logged in without an existing donor profile
          setCurrentPage('home');
          if (window.location.hash === '#/dashboard') {
            window.history.replaceState(null, '', window.location.pathname + window.location.search);
          }
          void signOut(auth);
        }
      })
      .catch(() => {
        // Silently ignore background check failure if Firestore is temporarily unreachable
      });

    return () => {
      active = false;
    };
  }, [authReady, user, isDialogOpen]);

  const handleOpenForm = (event?: MouseEvent<HTMLAnchorElement | HTMLButtonElement>) => {
    event?.preventDefault();
    setIsDialogOpen(true);
  };

  const handleCloseForm = () => {
    setIsDialogOpen(false);
    // If user only signed in inside the donor form and closed without creating a profile, sign back out
    if (user && !savedProfileRef.current) {
      void signOut(auth);
    }
  };

  const handleOpenLogin = () => {
    setLoginError(null);
    setLoginNeedsProfile(false);
    setIsLoginOpen(true);
  };

  const handleCloseLogin = () => {
    setIsLoginOpen(false);
    setLoginError(null);
    setLoginNeedsProfile(false);
  };

  const handleJumpToDonorForm = () => {
    setIsLoginOpen(false);
    setLoginError(null);
    setLoginNeedsProfile(false);
    setIsDialogOpen(true);
  };

  // Used inside DonorDialog so new donors can verify their Google account while saving a profile
  const performGoogleSignInForForm = async (): Promise<User | null> => {
    if (isSigningIn) return null;
    setIsSigningIn(true);
    try {
      const credential = await signInWithPopup(auth, googleProvider);
      return credential.user;
    } catch (error) {
      const message = getAuthErrorMessage(error);
      if (message) showToast(message);
      return null;
    } finally {
      setIsSigningIn(false);
    }
  };

  // Used by LoginDialog: strictly blocks login unless a donor profile already exists in Firestore
  const handleLoginDialogSignIn = async () => {
    if (isSigningIn) return;
    setIsSigningIn(true);
    setLoginError(null);
    setLoginNeedsProfile(false);
    loginCheckActiveRef.current = true;

    try {
      const credential = await signInWithPopup(auth, googleProvider);
      let existingProfile: DonorProfile | null = null;
      try {
        existingProfile = await fetchOwnedDonorProfile(credential.user.uid);
      } catch {
        await signOut(auth);
        setSavedProfile(null);
        savedProfileRef.current = null;
        setLoginError('Could not verify your donor profile right now. Please try again.');
        return;
      }

      if (!existingProfile) {
        await signOut(auth);
        setSavedProfile(null);
        savedProfileRef.current = null;
        setLoginNeedsProfile(true);
        setLoginError(
          'No donor profile exists for this Google account. Please create a donor profile first to log in.'
        );
        return;
      }

      setSavedProfile(existingProfile);
      savedProfileRef.current = existingProfile;
      setIsLoginOpen(false);
      setLoginError(null);
      setLoginNeedsProfile(false);
      const firstName = existingProfile.name?.split(' ')[0] || credential.user.displayName?.split(' ')[0];
      showToast(firstName ? `Welcome back, ${firstName}!` : 'Signed in successfully.');
      navigateTo('dashboard');
    } catch (error) {
      const message = getAuthErrorMessage(error);
      if (message) {
        setLoginError(message);
      }
    } finally {
      loginCheckActiveRef.current = false;
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setSavedProfile(null);
      savedProfileRef.current = null;
      navigateTo('home');
      showToast('You have signed out.');
    } catch {
      showToast('Could not sign out right now. Please try again.');
    }
  };

  const isLoggedIn = user !== null && savedProfile !== null;
  const showingDashboard = currentPage === 'dashboard' && isLoggedIn;

  return (
    <>
      <Header
        hasProfile={savedProfile !== null}
        isSignedIn={isLoggedIn}
        isSigningIn={isSigningIn}
        currentPage={showingDashboard ? 'dashboard' : 'home'}
        onNavigate={navigateTo}
        onLoginClick={handleOpenLogin}
        onSignOut={handleSignOut}
        onOpenForm={handleOpenForm}
      />

      {showingDashboard ? (
        <main id="dashboard">
          <DashboardPage
            user={user}
            profile={savedProfile}
            onOpenForm={handleOpenForm}
            onSignOut={handleSignOut}
            onGoHome={() => navigateTo('home')}
          />
        </main>
      ) : (
        <main id="home">
          <Hero />
          <StatsStrip />
          <HowItWorks onOpenForm={handleOpenForm} />
          <SafetySection onOpenForm={handleOpenForm} />
          <ClosingCta onOpenForm={handleOpenForm} />
        </main>
      )}

      <Footer />

      <LoginDialog
        isOpen={isLoginOpen}
        isSigningIn={isSigningIn}
        errorMessage={loginError}
        showJoinAction={loginNeedsProfile}
        onClose={handleCloseLogin}
        onGoogleSignIn={handleLoginDialogSignIn}
        onOpenDonorForm={handleJumpToDonorForm}
      />

      <DonorDialog
        isOpen={isDialogOpen}
        user={user}
        initialProfile={savedProfile}
        onClose={handleCloseForm}
        onRequestSignIn={performGoogleSignInForForm}
        onProfileSaved={(profile) => {
          setSavedProfile(profile);
          savedProfileRef.current = profile;
        }}
        onProfileWithdrawn={() => {
          setSavedProfile(null);
          savedProfileRef.current = null;
          navigateTo('home');
          void signOut(auth);
        }}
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
