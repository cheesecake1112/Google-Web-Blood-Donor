import { useEffect, useRef, useState } from 'react';
import type { FormEvent, MouseEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  APP_DISPLAY_NAME,
  APP_ID,
  BLOOD_TYPES,
  COUNTRY_CODES,
  DISTANCE_OPTIONS,
  GENDER_OPTIONS,
  HEALTH_HISTORY_OPTIONS,
} from '../data/content';
import {
  CUSTOM_ID_MAX,
  CUSTOM_ID_MIN,
  deleteDonorProfileCloud,
  fetchOwnedDonorProfile,
  normalizeCustomDonorId,
  saveDonorProfileCloud,
  validateCustomDonorId,
} from '../lib/donorStorage';
import type {
  BloodType,
  DistanceOption,
  DonatedOption,
  DonorProfile,
  GenderOption,
  HealthHistoryValue,
  MedicationOption,
  WeightUnit,
} from '../types/donor';

interface DonorDialogProps {
  isOpen: boolean;
  user: User | null;
  initialProfile: DonorProfile | null;
  onClose: () => void;
  onRequestSignIn: () => Promise<User | null>;
  onProfileSaved: (profile: DonorProfile) => void;
  onProfileWithdrawn: () => void;
  onToast: (message: string) => void;
}

const EMPTY_PROFILE: DonorProfile = {
  donorId: '',
  name: '',
  email: '',
  phone: '',
  dob: '',
  bloodType: '',
  gender: '',
  city: '',
  postal: '',
  distance: 'Within 5 miles / 8 km',
  availability: '',
  donated: '',
  lastDonation: '',
  weight: '',
  weightUnit: 'kg',
  history: [],
  healthNotes: '',
  medication: '',
  notes: '',
  consent: false,
  savedAt: '',
};

function splitPhoneNumber(raw: string): { code: string; local: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { code: '+91', local: '' };
  const sortedCodes = [...COUNTRY_CODES].sort((a, b) => b.code.length - a.code.length);
  const matched = sortedCodes.find((item) => trimmed.startsWith(item.code));
  if (matched) {
    return {
      code: matched.code,
      local: trimmed.slice(matched.code.length).trim(),
    };
  }
  return { code: '+91', local: trimmed };
}

export default function DonorDialog({
  isOpen,
  user,
  initialProfile,
  onClose,
  onRequestSignIn,
  onProfileSaved,
  onProfileWithdrawn,
  onToast,
}: DonorDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const [values, setValues] = useState<DonorProfile>(EMPTY_PROFILE);
  const [countryCode, setCountryCode] = useState<string>('+91');
  const [phoneLocal, setPhoneLocal] = useState<string>('');
  const [loadedId, setLoadedId] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [wasExisting, setWasExisting] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      setSubmittedId(null);
      setFormError(null);
      if (initialProfile) {
        const parsed = splitPhoneNumber(initialProfile.phone);
        setCountryCode(parsed.code);
        setPhoneLocal(parsed.local);
        setValues(initialProfile);
        setLoadedId(initialProfile.donorId);
      } else {
        setCountryCode('+91');
        setPhoneLocal('');
        setLoadedId(null);
        setValues({
          ...EMPTY_PROFILE,
          name: user?.displayName ?? '',
          email: user?.email ?? '',
        });
      }
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen, initialProfile, user]);

  const handleClose = () => {
    if (isBusy) return;
    onClose();
  };

  const handleDialogClick = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target === dialogRef.current) {
      handleClose();
    }
  };

  const toggleHistory = (value: HealthHistoryValue) => {
    setValues((prev) => {
      const exists = prev.history.includes(value);
      if (exists) {
        return { ...prev, history: prev.history.filter((item) => item !== value) };
      }
      if (value === 'none') {
        return { ...prev, history: ['none'] };
      }
      return {
        ...prev,
        history: [...prev.history.filter((item) => item !== 'none'), value],
      };
    });
  };

  const handleLoadByCustomId = async () => {
    setFormError(null);
    const idError = validateCustomDonorId(values.donorId);
    if (idError) {
      setFormError(idError);
      return;
    }

    let activeUser = user;
    if (!activeUser) {
      setIsBusy(true);
      try {
        activeUser = await onRequestSignIn();
      } finally {
        setIsBusy(false);
      }
      if (!activeUser) {
        setFormError('Please sign in with Google to load your private donor profile.');
        return;
      }
    }

    const normalizedId = normalizeCustomDonorId(values.donorId);
    setIsBusy(true);
    try {
      const owned = await fetchOwnedDonorProfile(activeUser.uid);
      if (!owned || normalizeCustomDonorId(owned.donorId) !== normalizedId) {
        setLoadedId(null);
        setFormError(
          owned
            ? `Your account's saved profile uses the ID "${owned.donorId}".`
            : 'No saved profile uses that custom ID for your account yet. You can create it now.'
        );
        return;
      }
      const parsed = splitPhoneNumber(owned.phone);
      setCountryCode(parsed.code);
      setPhoneLocal(parsed.local);
      setValues(owned);
      setLoadedId(owned.donorId);
      onProfileSaved(owned);
      onToast(`Loaded profile "${owned.donorId}".`);
    } catch {
      setFormError(
        'Could not load your donor profile right now. Please confirm Firestore rules are published in your Firebase Console.'
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleWithdraw = async () => {
    if (!loadedId || !user) return;
    setIsBusy(true);
    setFormError(null);
    try {
      await deleteDonorProfileCloud(loadedId);
      setLoadedId(null);
      setCountryCode('+91');
      setPhoneLocal('');
      setValues({
        ...EMPTY_PROFILE,
        name: user.displayName ?? '',
        email: user.email ?? '',
      });
      onProfileWithdrawn();
      onToast(`Withdrew donor profile "${loadedId}".`);
      onClose();
    } catch {
      setFormError('Could not withdraw your profile right now. Please try again.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const form = formRef.current;
    if (!form || !form.reportValidity()) return;

    const idError = validateCustomDonorId(values.donorId);
    if (idError) {
      setFormError(idError);
      return;
    }

    let activeUser = user;
    if (!activeUser) {
      setIsBusy(true);
      try {
        activeUser = await onRequestSignIn();
      } finally {
        setIsBusy(false);
      }
      if (!activeUser) {
        setFormError('Please sign in with Google to save your donor profile to bludbond.');
        return;
      }
    }

    if (!activeUser.emailVerified) {
      setFormError('Please verify your Google email address before saving your donor profile.');
      return;
    }

    const normalizedId = normalizeCustomDonorId(values.donorId);
    const isEditingLoaded = loadedId === normalizedId;
    const fullPhone = `${countryCode} ${phoneLocal.trim()}`.slice(0, 40);

    setIsBusy(true);
    try {
      const saved = await saveDonorProfileCloud(
        activeUser.uid,
        { ...values, donorId: normalizedId, phone: fullPhone },
        isEditingLoaded
      );
      const nextProfile: DonorProfile = {
        ...values,
        donorId: saved.donorId,
        phone: fullPhone,
        ownerId: activeUser.uid,
        consent: true,
      };
      setLoadedId(saved.donorId);
      setWasExisting(isEditingLoaded);
      setSubmittedId(saved.donorId);
      onProfileSaved(nextProfile);
      onToast(
        isEditingLoaded
          ? `Updated donor profile "${saved.donorId}".`
          : `Created donor profile "${saved.donorId}".`
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      if (message.includes('permission-denied') || message.includes('Missing or insufficient')) {
        setFormError(
          `Could not save "${normalizedId}". That custom ID may already be taken, or paste firestore.rules into your Firebase Console (Firestore Database → Rules).`
        );
      } else {
        setFormError(
          'Could not save your donor profile right now. Confirm Firestore is created in your bludbond project and try again.'
        );
      }
    } finally {
      setIsBusy(false);
    }
  };

  const handleBack = () => {
    setSubmittedId(null);
    setFormError(null);
    handleClose();
  };

  const isSubmitted = submittedId !== null;
  const isEditingCurrent = loadedId !== null && normalizeCustomDonorId(values.donorId) === loadedId;

  return (
    <dialog
      ref={dialogRef}
      id="donorDialog"
      className="donor-dialog"
      aria-labelledby="formTitle"
      onClick={handleDialogClick}
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
    >
      <div className="form-shell">
        <button
          type="button"
          className="close-dialog"
          aria-label="Close form"
          onClick={handleClose}
        >
          ×
        </button>

        <div className="form-heading" hidden={isSubmitted}>
          <div className="eyebrow">
            {isEditingCurrent ? 'Your saved donor profile' : 'Your good deed starts here'}
          </div>
          <h2 id="formTitle">
            {isEditingCurrent ? (
              <>
                Update your
                <br />
                <em>donor profile.</em>
              </>
            ) : (
              <>
                Let&apos;s get to
                <br />
                <em>know you.</em>
              </>
            )}
          </h2>
          <p>
            Choose your own custom donor ID—nothing is randomly generated. Required fields are
            marked.
          </p>
        </div>

        <form ref={formRef} id="donorForm" hidden={isSubmitted} onSubmit={handleSubmit}>
          {formError && (
            <p className="form-error" role="alert">
              {formError}
            </p>
          )}

          <div className="form-grid">
            <label className="wide">
              Custom donor ID <span>*</span>
              <div className="id-row">
                <input
                  name="donorId"
                  required
                  disabled={isBusy}
                  minLength={CUSTOM_ID_MIN}
                  maxLength={CUSTOM_ID_MAX}
                  placeholder={`e.g. ${APP_ID}-01`}
                  value={values.donorId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setValues((prev) => ({ ...prev, donorId: nextId }));
                    if (loadedId && normalizeCustomDonorId(nextId) !== loadedId) {
                      setLoadedId(null);
                    }
                  }}
                />
                <button
                  type="button"
                  className="button-lookup"
                  disabled={isBusy}
                  onClick={handleLoadByCustomId}
                >
                  Load
                </button>
              </div>
              <small className="field-hint">
                3–32 letters, numbers, or hyphens. Saved under this exact ID in your bludbond
                database.
              </small>
            </label>

            <label>
              Full name <span>*</span>
              <input
                name="name"
                autoComplete="name"
                required
                maxLength={120}
                placeholder="The name you go by"
                value={values.name}
                onChange={(e) => setValues((prev) => ({ ...prev, name: e.target.value }))}
              />
            </label>
            <label>
              Email address <span>*</span>
              <input
                name="email"
                type="email"
                autoComplete="email"
                required
                maxLength={160}
                placeholder="you@example.com"
                value={values.email}
                onChange={(e) => setValues((prev) => ({ ...prev, email: e.target.value }))}
              />
            </label>
            <label>
              Phone number <span>*</span>
              <div className="phone-row">
                <select
                  name="countryCode"
                  aria-label="Country code"
                  className="country-code-select"
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value)}
                >
                  {COUNTRY_CODES.map((item) => (
                    <option key={item.code} value={item.code}>
                      {item.label}
                    </option>
                  ))}
                </select>
                <input
                  name="phone"
                  type="tel"
                  autoComplete="tel-national"
                  required
                  maxLength={25}
                  placeholder="98765 43210"
                  value={phoneLocal}
                  onChange={(e) => setPhoneLocal(e.target.value)}
                />
              </div>
            </label>
            <label>
              Date of birth <span>*</span>
              <input
                name="dob"
                type="date"
                required
                value={values.dob}
                onChange={(e) => setValues((prev) => ({ ...prev, dob: e.target.value }))}
              />
            </label>
            <label>
              Blood group <span>*</span>
              <select
                name="bloodType"
                required
                value={values.bloodType}
                onChange={(e) =>
                  setValues((prev) => ({ ...prev, bloodType: e.target.value as BloodType | '' }))
                }
              >
                <option value="">Choose your type</option>
                {BLOOD_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Gender (optional)
              <select
                name="gender"
                value={values.gender}
                onChange={(e) =>
                  setValues((prev) => ({ ...prev, gender: e.target.value as GenderOption }))
                }
              >
                {GENDER_OPTIONS.map((option) => (
                  <option key={option.value || 'prefer-not'} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="wide">
              City or town <span>*</span>
              <input
                name="city"
                autoComplete="address-level2"
                required
                maxLength={120}
                placeholder="Where would you donate?"
                value={values.city}
                onChange={(e) => setValues((prev) => ({ ...prev, city: e.target.value }))}
              />
            </label>
            <label>
              Postal code{' '}
              <input
                name="postal"
                autoComplete="postal-code"
                maxLength={24}
                placeholder="Optional"
                value={values.postal}
                onChange={(e) => setValues((prev) => ({ ...prev, postal: e.target.value }))}
              />
            </label>
            <label>
              How far can you travel?{' '}
              <select
                name="distance"
                value={values.distance}
                onChange={(e) =>
                  setValues((prev) => ({ ...prev, distance: e.target.value as DistanceOption }))
                }
              >
                {DISTANCE_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>
            <label className="wide">
              When are you usually available?{' '}
              <input
                name="availability"
                maxLength={200}
                placeholder="Weekdays, weekends, mornings…"
                value={values.availability}
                onChange={(e) => setValues((prev) => ({ ...prev, availability: e.target.value }))}
              />
            </label>
          </div>

          <div className="form-divider">
            <span>Health &amp; donation screening</span>
            <small>
              These answers help with preliminary matching only. Please share only what you&apos;re
              comfortable sharing. A donation center will screen you directly.
            </small>
          </div>

          <div className="form-grid">
            <fieldset className="wide">
              <legend>
                Have you donated blood before? <span>*</span>
              </legend>
              <div className="choice-row">
                {(
                  [
                    { value: 'yes', label: 'Yes' },
                    { value: 'no', label: 'No' },
                    { value: 'unsure', label: 'Not sure' },
                  ] as const
                ).map((option) => (
                  <label key={option.value}>
                    <input
                      type="radio"
                      name="donated"
                      value={option.value}
                      required
                      checked={values.donated === option.value}
                      onChange={() =>
                        setValues((prev) => ({ ...prev, donated: option.value as DonatedOption }))
                      }
                    />{' '}
                    {option.label}
                  </label>
                ))}
              </div>
            </fieldset>

            <label>
              Most recent donation (if known)
              <input
                name="lastDonation"
                type="date"
                value={values.lastDonation}
                onChange={(e) => setValues((prev) => ({ ...prev, lastDonation: e.target.value }))}
              />
            </label>

            <label>
              Current weight (optional)
              <div className="input-unit">
                <input
                  name="weight"
                  type="number"
                  min={1}
                  max={500}
                  step="any"
                  placeholder="Your choice"
                  value={values.weight}
                  onChange={(e) => setValues((prev) => ({ ...prev, weight: e.target.value }))}
                />
                <select
                  name="weightUnit"
                  aria-label="Weight unit"
                  value={values.weightUnit}
                  onChange={(e) =>
                    setValues((prev) => ({ ...prev, weightUnit: e.target.value as WeightUnit }))
                  }
                >
                  <option value="kg">kg</option>
                  <option value="lb">lb</option>
                </select>
              </div>
            </label>

            <fieldset className="wide">
              <legend>
                Do any of these apply currently or in the past? <span>*</span>
              </legend>
              <small>
                Select any that you wish to disclose. This is not a medical eligibility test.
              </small>
              <div className="check-grid">
                {HEALTH_HISTORY_OPTIONS.map((item) => (
                  <label key={item.value}>
                    <input
                      type="checkbox"
                      name="history"
                      value={item.value}
                      checked={values.history.includes(item.value)}
                      onChange={() => toggleHistory(item.value)}
                    />{' '}
                    {item.label}
                  </label>
                ))}
              </div>
            </fieldset>

            <label className="wide">
              Allergies or other health information you&apos;d like the blood center to know
              <textarea
                name="healthNotes"
                rows={3}
                maxLength={1000}
                placeholder="Optional. Please don't include information you don't want shared."
                value={values.healthNotes}
                onChange={(e) => setValues((prev) => ({ ...prev, healthNotes: e.target.value }))}
              />
            </label>

            <fieldset className="wide">
              <legend>
                Are you currently taking medication you think may be relevant? <span>*</span>
              </legend>
              <div className="choice-row">
                {(
                  [
                    { value: 'yes', label: 'Yes' },
                    { value: 'no', label: 'No' },
                    { value: 'prefer', label: 'Prefer to discuss privately' },
                  ] as const
                ).map((option) => (
                  <label key={option.value}>
                    <input
                      type="radio"
                      name="medication"
                      value={option.value}
                      required
                      checked={values.medication === option.value}
                      onChange={() =>
                        setValues((prev) => ({
                          ...prev,
                          medication: option.value as MedicationOption,
                        }))
                      }
                    />{' '}
                    {option.label}
                  </label>
                ))}
              </div>
            </fieldset>

            <label className="wide">
              Anything else you&apos;d like us to know?{' '}
              <textarea
                name="notes"
                rows={2}
                maxLength={1000}
                placeholder="Optional"
                value={values.notes}
                onChange={(e) => setValues((prev) => ({ ...prev, notes: e.target.value }))}
              />
            </label>
          </div>

          <label className="consent">
            <input
              type="checkbox"
              name="consent"
              required
              checked={values.consent}
              onChange={(e) => setValues((prev) => ({ ...prev, consent: e.target.checked }))}
            />
            <span>
              I agree that {APP_DISPLAY_NAME} may use these details to create my donor profile and
              contact me about a potential match. I understand I can withdraw at any time, and that
              a blood center makes all donation eligibility decisions. <b>*</b>
            </span>
          </label>

          <button className="button button-primary submit-button" type="submit" disabled={isBusy}>
            {isBusy
              ? 'Saving…'
              : isEditingCurrent
                ? 'Save profile changes'
                : user
                  ? 'Create my donor profile'
                  : 'Sign in with Google & save profile'}{' '}
            <span>↗</span>
          </button>

          {loadedId && user && (
            <div className="form-footer-actions">
              <button
                type="button"
                className="button-withdraw"
                disabled={isBusy}
                onClick={handleWithdraw}
              >
                Withdraw profile &ldquo;{loadedId}&rdquo;
              </button>
            </div>
          )}

          <p className="privacy-note">
            Saved privately under your custom donor ID in your Firebase project{' '}
            <strong>bludbond</strong>. Only your signed-in account can view, edit, or withdraw it.
          </p>
        </form>

        <div className="success-state" hidden={!isSubmitted}>
          <div className="success-icon">✓</div>
          <h2>
            You&apos;re on your way
            <br />
            to doing <em>something good.</em>
          </h2>
          {submittedId && <div className="custom-id-badge">Donor ID: {submittedId}</div>}
          <p>
            {wasExisting
              ? 'Your donor profile updates are saved privately under your custom ID in bludbond.'
              : 'Your donor profile is saved privately under your custom ID in bludbond. You can return anytime to update or withdraw it.'}
          </p>
          <button
            type="button"
            className="button button-primary close-success"
            onClick={handleBack}
          >
            Back to {APP_DISPLAY_NAME} <span>↗</span>
          </button>
        </div>
      </div>
    </dialog>
  );
}
