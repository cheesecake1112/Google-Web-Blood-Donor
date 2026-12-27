import type { MouseEvent } from 'react';

interface HeroProps {
  userName: string | null;
  hasProfile: boolean;
  isSigningIn: boolean;
  onOpenForm: (event?: MouseEvent<HTMLButtonElement>) => void;
  onGoogleClick: () => void;
  onSignOut: () => void;
}

export default function Hero({
  userName,
  hasProfile,
  isSigningIn,
  onOpenForm,
  onGoogleClick,
  onSignOut,
}: HeroProps) {
  return (
    <section className="hero">
      <div className="hero-copy">
        <div className="eyebrow">
          <span className="pulse" /> A little kindness goes a long way
        </div>
        <h1>
          Someone out there
          <br />
          needs <em>your kind</em>
          <br />
          of wonderful.
        </h1>
        <p className="hero-lede">
          One donation can give someone more birthdays, more hugs, more ordinary Tuesdays. Be the
          reason they get them.
        </p>
        <div className="hero-actions">
          <button type="button" className="button button-primary" onClick={onOpenForm}>
            {hasProfile ? 'View or update profile' : 'Join our donor community'} <span>↗</span>
          </button>
          {userName ? (
            <div className="signed-in-controls">
              <span className="signed-in-label">
                Hi, <strong>{userName}</strong>
              </span>
              <button type="button" className="sign-out-link" onClick={onSignOut}>
                Sign out
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="button button-quiet"
              id="googleButton"
              disabled={isSigningIn}
              onClick={onGoogleClick}
            >
              <span className="google-g">G</span>{' '}
              {isSigningIn ? 'Signing in…' : 'Continue with Google'}
            </button>
          )}
        </div>
        <div className="trust-line">
          <div className="avatar-stack">
            <span>R</span>
            <span>M</span>
            <span>A</span>
            <span>+</span>
          </div>
          <span>
            <strong>2,400+</strong> kind humans have joined
          </span>
        </div>
      </div>

      <div className="hero-art" aria-label="Illustration of a heart and a blood donation bandage">
        <div className="sun-disc" />
        <div className="art-note note-one">
          a small act
          <br />
          of huge love <b>♡</b>
        </div>
        <div className="art-note note-two">
          good things
          <br />
          are in your veins <b>✦</b>
        </div>
        <div className="heart-wrap">
          <svg viewBox="0 0 310 300" role="img" aria-label="Red heart">
            <path
              d="M155 278C130 256 35 183 28 116 21 51 91 27 132 70c10 10 17 20 23 31 6-11 13-21 23-31 41-43 111-19 104 46-7 67-102 140-127 162Z"
              fill="#AD2831"
            />
            <path
              d="M82 113c-2-25 15-43 38-42"
              fill="none"
              stroke="#F3E6BD"
              strokeOpacity="0.65"
              strokeWidth="9"
              strokeLinecap="round"
            />
            <path
              d="M156 101v112m-57-56h114"
              stroke="#F3E6BD"
              strokeWidth="12"
              strokeLinecap="round"
            />
            <circle cx="156" cy="157" r="23" fill="#F3E6BD" />
            <path
              d="M155 149c-4-7-15-5-15 3 0 9 15 18 15 18s15-9 15-18c0-8-11-10-15-3Z"
              fill="#640D14"
            />
          </svg>
        </div>
        <div className="spark spark-a">✳</div>
        <div className="spark spark-b">✦</div>
        <div className="spark spark-c">·</div>
        <div className="art-caption">
          <span className="caption-icon">♡</span>
          <span>
            <b>Be someone&apos;s good day.</b>
            <small>It starts with showing up.</small>
          </span>
        </div>
      </div>

      <div className="hero-bottom">
        <span>01 / 03</span>
        <span className="scroll-line" />
        <span>Scroll to meet your people</span>
      </div>
    </section>
  );
}
