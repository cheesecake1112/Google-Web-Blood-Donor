import type { MouseEvent } from 'react';
import type { User } from 'firebase/auth';
import { HEALTH_HISTORY_OPTIONS } from '../data/content';
import type { DonorProfile } from '../types/donor';

interface DashboardPageProps {
  user: User;
  profile: DonorProfile;
  onOpenForm: (event?: MouseEvent<HTMLButtonElement>) => void;
  onSignOut: () => void;
  onGoHome: () => void;
}

function formatHistoryLabels(values: DonorProfile['history']): string {
  if (!values || values.length === 0) return 'Not specified';
  const map = new Map<string, string>(
    HEALTH_HISTORY_OPTIONS.map((item) => [item.value, item.label])
  );
  return values.map((v) => map.get(v) ?? v).join(', ');
}

function formatSavedDate(iso: string): string {
  if (!iso) return 'Just saved';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Saved';
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export default function DashboardPage({
  user,
  profile,
  onOpenForm,
  onSignOut,
  onGoHome,
}: DashboardPageProps) {
  const firstName =
    profile.name?.split(' ')[0] ||
    user.displayName?.split(' ')[0] ||
    user.email?.split('@')[0] ||
    'Friend';

  return (
    <section className="dashboard">
      <div className="dashboard-hero">
        <div>
          <div className="eyebrow">
            <span className="pulse" /> Member dashboard
          </div>
          <h1>
            Welcome back, <em>{firstName}.</em>
          </h1>
          <p className="dashboard-lede">
            Your private <strong>blud bond.</strong> space—view your donor card, check your
            details, and update your profile whenever you need.
          </p>
        </div>

        <div className="dashboard-actions">
          <button type="button" className="button button-primary" onClick={onOpenForm}>
            Edit donor profile <span>↗</span>
          </button>
          <button type="button" className="button button-outline dashboard-back" onClick={onGoHome}>
            ← Back to home
          </button>
        </div>
      </div>

      <div className="dashboard-cards">
        <article className="dash-card">
          <span className="dash-label">Donor Profile</span>
          <strong className="dash-value">{profile.bloodType || '—'}</strong>
          <p className="dash-meta">
            Donor ID: <strong>{profile.donorId}</strong>
            <br />
            {profile.city || 'Location not set'}
          </p>
        </article>

        <article className="dash-card">
          <span className="dash-label">Signed-in Account</span>
          <strong className="dash-value dash-value-sm">{user.displayName || firstName}</strong>
          <p className="dash-meta">{user.email || 'Google account verified'}</p>
          <button type="button" className="dash-inline-link" onClick={onSignOut}>
            Log out →
          </button>
        </article>

        <article className="dash-card dash-card-light">
          <span className="dash-label">Donation Readiness</span>
          <strong className="dash-value dash-value-sm">
            {profile.distance || 'Flexible radius'}
          </strong>
          <p className="dash-meta">
            {profile.donated === 'yes' && profile.lastDonation
              ? `Last donated: ${profile.lastDonation}`
              : profile.donated === 'no'
                ? 'First-time donor'
                : 'Update donation history anytime.'}
          </p>
        </article>
      </div>

      <div className="dashboard-panel">
        <div className="dash-panel-head">
          <div>
            <span className="dash-label dash-label-dark">Saved Profile Summary</span>
            <h2>{profile.name || user.displayName || 'Your Donor Card'}</h2>
          </div>
          <span className="dash-updated">Updated {formatSavedDate(profile.savedAt)}</span>
        </div>

        <dl className="dash-details-grid">
          <div>
            <dt>Custom Donor ID</dt>
            <dd>{profile.donorId}</dd>
          </div>
          <div>
            <dt>Blood Type</dt>
            <dd>{profile.bloodType || 'Not specified'}</dd>
          </div>
          <div>
            <dt>Email</dt>
            <dd>{profile.email || user.email || '—'}</dd>
          </div>
          <div>
            <dt>Phone</dt>
            <dd>{profile.phone || 'Not provided'}</dd>
          </div>
          <div>
            <dt>Location</dt>
            <dd>
              {[profile.city, profile.postal].filter(Boolean).join(', ') || 'Not specified'}
            </dd>
          </div>
          <div>
            <dt>Availability</dt>
            <dd>{profile.availability || 'Not specified'}</dd>
          </div>
          <div>
            <dt>Weight</dt>
            <dd>{profile.weight ? `${profile.weight} ${profile.weightUnit}` : 'Not specified'}</dd>
          </div>
          <div>
            <dt>Health History</dt>
            <dd>{formatHistoryLabels(profile.history)}</dd>
          </div>
          {profile.notes ? (
            <div className="dash-detail-wide">
              <dt>Notes</dt>
              <dd>{profile.notes}</dd>
            </div>
          ) : null}
        </dl>

        <div className="dash-panel-actions">
          <button type="button" className="button button-primary dash-btn-cherry" onClick={onOpenForm}>
            Update donor details <span>↗</span>
          </button>
        </div>
      </div>
    </section>
  );
}
