import { useEffect, useRef, useState } from 'react';
import type { FormEvent, MouseEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  APP_DISPLAY_NAME,
  APP_ID,
  AVAILABILITY_OPTIONS,
  BLOOD_TYPES,
  COUNTRY_CODES,
  GENDER_OPTIONS,
  HEALTH_HISTORY_OPTIONS,
} from '../data/content';
import {
  CUSTOM_ID_MAX,
  CUSTOM_ID_MIN,
  checkDonorIdExists,
  deleteDonorProfileCloud,
  fetchOwnedDonorProfile,
  findAvailableDonorIdSuggestions,
  normalizeCustomDonorId,
  saveDonorProfileCloud,
  validateCustomDonorId,
} from '../lib/donorStorage';
import SearchableSelect from './SearchableSelect';
import type { SelectOption } from './SearchableSelect';
import ThemeDatePicker from './ThemeDatePicker';
import type {
  BloodType,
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

type CscModule = typeof import('country-state-city');

function parseSavedLocation(raw: string): { city: string; state: string; country: string } {
  const parts = raw
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length >= 3) {
    return {
      city: parts.slice(0, parts.length - 2).join(', '),
      state: parts[parts.length - 2],
      country: parts[parts.length - 1],
    };
  }
  if (parts.length === 2) {
    return { city: parts[0], state: '', country: parts[1] };
  }
  return { city: parts[0] ?? '', state: '', country: '' };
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
  const [idStatus, setIdStatus] = useState<
    'idle' | 'checking' | 'available' | 'taken' | 'unknown' | 'invalid'
  >('idle');
  const [idSuggestions, setIdSuggestions] = useState<string[]>([]);
  const [csc, setCsc] = useState<CscModule | null>(null);
  const [selectedCountryCode, setSelectedCountryCode] = useState('');
  const [selectedCountryName, setSelectedCountryName] = useState('');
  const [selectedStateCode, setSelectedStateCode] = useState('');
  const [selectedStateName, setSelectedStateName] = useState('');
  const [selectedCityName, setSelectedCityName] = useState('');

  // Lazy-load complete worldwide Country / State / City dataset only when dialog opens
  useEffect(() => {
    if (!isOpen || csc) return;
    let active = true;
    void import('country-state-city').then((mod) => {
      if (active) setCsc(mod);
    });
    return () => {
      active = false;
    };
  }, [isOpen, csc]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      setSubmittedId(null);
      setFormError(null);
      setIdStatus('idle');
      setIdSuggestions([]);
      if (initialProfile) {
        const parsed = splitPhoneNumber(initialProfile.phone);
        setCountryCode(parsed.code);
        setPhoneLocal(parsed.local);
        const loc = parseSavedLocation(initialProfile.city);
        setSelectedCountryName(loc.country);
        setSelectedStateName(loc.state);
        setSelectedCityName(loc.city);
        setSelectedCountryCode('');
        setSelectedStateCode('');
        setValues(initialProfile);
        setLoadedId(initialProfile.donorId);
      } else {
        setCountryCode('+91');
        setPhoneLocal('');
        setSelectedCountryCode('');
        setSelectedCountryName('');
        setSelectedStateCode('');
        setSelectedStateName('');
        setSelectedCityName('');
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

  // Resolve ISO country/state codes once dataset finishes loading for an existing profile
  useEffect(() => {
    if (!csc || !selectedCountryName || selectedCountryCode) return;
    const matchedCountry = csc.Country.getAllCountries().find(
      (c) => c.name.toLowerCase() === selectedCountryName.toLowerCase()
    );
    if (!matchedCountry) return;
    setSelectedCountryCode(matchedCountry.isoCode);
    setSelectedCountryName(matchedCountry.name);
    if (selectedStateName) {
      const matchedState = csc.State.getStatesOfCountry(matchedCountry.isoCode).find(
        (s) => s.name.toLowerCase() === selectedStateName.toLowerCase()
      );
      if (matchedState) {
        setSelectedStateCode(matchedState.isoCode);
        setSelectedStateName(matchedState.name);
      }
    }
  }, [csc, selectedCountryName, selectedCountryCode, selectedStateName]);

  // Real-time debounced Donor ID availability check + available recommendations
  useEffect(() => {
    if (!isOpen || submittedId !== null) return;

    const rawId = values.donorId;
    if (!rawId.trim()) {
      setIdStatus('idle');
      setIdSuggestions([]);
      return;
    }

    const normalizedId = normalizeCustomDonorId(rawId);
    if (loadedId && normalizedId === loadedId) {
      setIdStatus('idle');
      setIdSuggestions([]);
      return;
    }

    if (validateCustomDonorId(rawId)) {
      setIdStatus('invalid');
      setIdSuggestions([]);
      return;
    }

    if (!user) {
      setIdStatus('idle');
      setIdSuggestions([]);
      return;
    }

    let active = true;
    setIdStatus('checking');
    setIdSuggestions([]);

    const timer = window.setTimeout(() => {
      checkDonorIdExists(normalizedId)
        .then(async (exists) => {
          if (!active) return;
          if (exists === false) {
            setIdStatus('available');
            setIdSuggestions([]);
          } else if (exists === true) {
            setIdStatus('taken');
            const suggestions = await findAvailableDonorIdSuggestions(normalizedId, 3);
            if (active) {
              setIdSuggestions(suggestions);
            }
          } else {
            setIdStatus('unknown');
            setIdSuggestions([]);
          }
        })
        .catch(() => {
          if (active) {
            setIdStatus('unknown');
            setIdSuggestions([]);
          }
        });
    }, 380);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [values.donorId, isOpen, submittedId, loadedId, user]);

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

    if (!values.dob) {
      setFormError('Please select your date of birth.');
      return;
    }

    if (!values.gender) {
      setFormError('Please select your gender.');
      return;
    }

    if (!selectedCountryName) {
      setFormError('Please select your country.');
      return;
    }

    const availableStates =
      csc && selectedCountryCode ? csc.State.getStatesOfCountry(selectedCountryCode) : [];
    if (availableStates.length > 0 && !selectedStateName) {
      setFormError('Please select your state or province.');
      return;
    }

    if (!selectedCityName) {
      setFormError('Please select your city.');
      return;
    }

    if (values.donated === 'yes' && !values.lastDonation) {
      setFormError('Please select your most recent donation date.');
      return;
    }

    const formattedCity = [selectedCityName, selectedStateName, selectedCountryName]
      .filter(Boolean)
      .join(', ')
      .slice(0, 120);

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
      if (!isEditingLoaded) {
        const owned = await fetchOwnedDonorProfile(activeUser.uid);
        if (owned && normalizeCustomDonorId(owned.donorId) === normalizedId) {
          setFormError(
            `The donor ID "${normalizedId}" already exists on your account. Please choose a different ID or edit your existing profile.`
          );
          return;
        }
        const exists = await checkDonorIdExists(normalizedId);
        if (exists === true) {
          setIdStatus('taken');
          const suggestions = await findAvailableDonorIdSuggestions(normalizedId, 3);
          setIdSuggestions(suggestions);
          setFormError(
            `The donor ID "${normalizedId}" is already taken. Pick one of the suggested IDs below.`
          );
          return;
        }
      }

      const nextLastDonation = values.donated === 'yes' ? values.lastDonation : '';
      const saved = await saveDonorProfileCloud(
        activeUser.uid,
        {
          ...values,
          donorId: normalizedId,
          phone: fullPhone,
          city: formattedCity,
          lastDonation: nextLastDonation,
        },
        isEditingLoaded
      );
      const nextProfile: DonorProfile = {
        ...values,
        donorId: saved.donorId,
        phone: fullPhone,
        city: formattedCity,
        lastDonation: nextLastDonation,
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
          `Could not save "${normalizedId}". That donor ID may already be taken, or confirm your latest firestore.rules are published in Firebase Console.`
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
        </div>

        <form ref={formRef} id="donorForm" hidden={isSubmitted} onSubmit={handleSubmit}>
          {formError && (
            <p className="form-error" role="alert">
              {formError}
            </p>
          )}

          <div className="form-grid">
            <div className="field-block wide">
              <label className="field-label" htmlFor="donorIdInput">
                Custom donor ID <span>*</span>
              </label>
              <input
                id="donorIdInput"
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
              <small className="field-hint">
                8–15 letters, numbers, or hyphens (not case-sensitive).
              </small>

              {idStatus === 'checking' && (
                <div className="id-status is-checking" aria-live="polite">
                  Checking availability…
                </div>
              )}

              {idStatus === 'available' && (
                <div className="id-status is-available" aria-live="polite">
                  ✓ &ldquo;{normalizeCustomDonorId(values.donorId)}&rdquo; is available
                </div>
              )}

              {idStatus === 'unknown' && (
                <div className="id-status is-unknown" aria-live="polite">
                  Valid format — availability will be confirmed when you save.
                </div>
              )}

              {idStatus === 'invalid' && values.donorId.trim().length > 0 && (
                <div className="id-status is-taken" aria-live="polite">
                  {validateCustomDonorId(values.donorId)}
                </div>
              )}

              {idStatus === 'taken' && (
                <div className="id-status is-taken" aria-live="polite">
                  <span>
                    &ldquo;{normalizeCustomDonorId(values.donorId)}&rdquo; is already taken.
                  </span>
                  {idSuggestions.length > 0 && (
                    <div className="id-suggestions" role="group" aria-label="Suggested donor IDs">
                      <span className="id-suggestions-label">Try:</span>
                      {idSuggestions.map((suggestion) => (
                        <button
                          key={suggestion}
                          type="button"
                          className="id-suggestion-chip"
                          onClick={() => {
                            setValues((prev) => ({ ...prev, donorId: suggestion }));
                            setFormError(null);
                            setIdStatus('available');
                            setIdSuggestions([]);
                          }}
                        >
                          {suggestion}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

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
            <div className="field-block">
              <span className="field-label">
                Date of birth <span>*</span>
              </span>
              <ThemeDatePicker
                name="dob"
                value={values.dob}
                required
                disabled={isBusy}
                defaultYearOffset={-22}
                align="right"
                placeholder="Select date of birth"
                onChange={(nextDob) => setValues((prev) => ({ ...prev, dob: nextDob }))}
              />
            </div>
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
              Gender <span>*</span>
              <select
                name="gender"
                required
                value={values.gender}
                onChange={(e) =>
                  setValues((prev) => ({ ...prev, gender: e.target.value as GenderOption }))
                }
              >
                <option value="">Choose gender</option>
                {GENDER_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <div className="field-block">
              <span className="field-label">
                Country <span>*</span>
              </span>
              <SearchableSelect
                name="country"
                value={selectedCountryCode}
                options={
                  csc
                    ? csc.Country.getAllCountries().map((c): SelectOption => ({
                        value: c.isoCode,
                        label: c.name,
                      }))
                    : []
                }
                placeholder={csc ? 'Select country' : 'Loading countries…'}
                searchPlaceholder="Search country…"
                disabled={isBusy || !csc}
                onChange={(opt) => {
                  setSelectedCountryCode(opt?.value ?? '');
                  setSelectedCountryName(opt?.label ?? '');
                  setSelectedStateCode('');
                  setSelectedStateName('');
                  setSelectedCityName('');
                }}
              />
            </div>

            <div className="field-block">
              <span className="field-label">
                State / Province{' '}
                {(!csc ||
                  !selectedCountryCode ||
                  csc.State.getStatesOfCountry(selectedCountryCode).length > 0) && (
                  <span>*</span>
                )}
              </span>
              <SearchableSelect
                name="state"
                align="right"
                value={selectedStateCode}
                options={
                  csc && selectedCountryCode
                    ? csc.State.getStatesOfCountry(selectedCountryCode).map(
                        (s): SelectOption => ({
                          value: s.isoCode,
                          label: s.name,
                        })
                      )
                    : []
                }
                placeholder={
                  !selectedCountryCode
                    ? 'Select country first'
                    : csc && csc.State.getStatesOfCountry(selectedCountryCode).length === 0
                      ? 'No states listed'
                      : 'Select state'
                }
                searchPlaceholder="Search state…"
                disabled={
                  isBusy ||
                  !csc ||
                  !selectedCountryCode ||
                  csc.State.getStatesOfCountry(selectedCountryCode).length === 0
                }
                onChange={(opt) => {
                  setSelectedStateCode(opt?.value ?? '');
                  setSelectedStateName(opt?.label ?? '');
                  setSelectedCityName('');
                }}
              />
            </div>

            <div className="field-block wide">
              <span className="field-label">
                City or town <span>*</span>
              </span>
              {(() => {
                const stateList =
                  csc && selectedCountryCode
                    ? csc.State.getStatesOfCountry(selectedCountryCode)
                    : [];
                const needsState = stateList.length > 0;
                const cityList =
                  csc && selectedCountryCode
                    ? selectedStateCode
                      ? csc.City.getCitiesOfState(selectedCountryCode, selectedStateCode)
                      : !needsState
                        ? csc.City.getCitiesOfCountry(selectedCountryCode) ?? []
                        : []
                    : [];
                const cityOptions: SelectOption[] = cityList.map((city) => ({
                  value: city.name,
                  label: city.name,
                }));
                const canSelectCity =
                  !isBusy && Boolean(csc && selectedCountryCode && (!needsState || selectedStateCode));

                return cityOptions.length > 0 || !canSelectCity ? (
                  <SearchableSelect
                    name="city"
                    value={selectedCityName}
                    options={cityOptions}
                    placeholder={
                      !selectedCountryCode
                        ? 'Select country first'
                        : needsState && !selectedStateCode
                          ? 'Select state first'
                          : 'Select city'
                    }
                    searchPlaceholder="Search exact city name…"
                    disabled={!canSelectCity}
                    onChange={(opt) => {
                      const nextCity = opt?.label ?? '';
                      setSelectedCityName(nextCity);
                      setValues((prev) => ({
                        ...prev,
                        city: [nextCity, selectedStateName, selectedCountryName]
                          .filter(Boolean)
                          .join(', '),
                      }));
                    }}
                  />
                ) : (
                  <input
                    name="city"
                    required
                    maxLength={80}
                    placeholder="Type your city or town"
                    value={selectedCityName}
                    onChange={(e) => setSelectedCityName(e.target.value)}
                  />
                );
              })()}
            </div>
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
              When are you usually available?{' '}
              <select
                name="availability"
                value={values.availability}
                onChange={(e) => setValues((prev) => ({ ...prev, availability: e.target.value }))}
              >
                <option value="">Select availability (optional)</option>
                {values.availability &&
                  !AVAILABILITY_OPTIONS.includes(values.availability) && (
                    <option value={values.availability}>{values.availability}</option>
                  )}
                {AVAILABILITY_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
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
                        setValues((prev) => ({
                          ...prev,
                          donated: option.value as DonatedOption,
                          lastDonation: option.value === 'yes' ? prev.lastDonation : '',
                        }))
                      }
                    />{' '}
                    {option.label}
                  </label>
                ))}
              </div>
            </fieldset>

            {values.donated === 'yes' && (
              <div className="field-block">
                <span className="field-label">
                  Most recent donation <span>*</span>
                </span>
                <ThemeDatePicker
                  name="lastDonation"
                  value={values.lastDonation}
                  required
                  disabled={isBusy}
                  placeholder="Select date"
                  onChange={(nextDate) =>
                    setValues((prev) => ({ ...prev, lastDonation: nextDate }))
                  }
                />
              </div>
            )}

            <label className={values.donated === 'yes' ? undefined : 'wide'}>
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
