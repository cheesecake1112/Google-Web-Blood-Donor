import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  BLOOD_TYPES,
  GENDER_OPTIONS,
  HEALTH_HISTORY_OPTIONS,
} from '../data/content';
import type {
  BloodType,
  DonatedOption,
  DonorProfile,
  GenderOption,
  HealthHistoryValue,
  MedicationOption,
  WeightUnit,
} from '../types/donor';
import { OperationType, db, handleFirestoreError } from './firebase';

export const CUSTOM_ID_PATTERN = /^[a-zA-Z0-9-]+$/;
export const CUSTOM_ID_MIN = 8;
export const CUSTOM_ID_MAX = 15;

const DONORS_COLLECTION = 'donors';
const ALLOWED_HISTORY = new Set<string>(HEALTH_HISTORY_OPTIONS.map((item) => item.value));
const ALLOWED_GENDERS = new Set<string>(GENDER_OPTIONS.map((item) => item.value));

export function normalizeCustomDonorId(raw: string): string {
  return raw.trim().toLowerCase();
}

export function validateCustomDonorId(raw: string): string | null {
  const id = normalizeCustomDonorId(raw);
  if (id.length < CUSTOM_ID_MIN || id.length > CUSTOM_ID_MAX) {
    return `Choose a donor ID between ${CUSTOM_ID_MIN} and ${CUSTOM_ID_MAX} characters.`;
  }
  if (!CUSTOM_ID_PATTERN.test(id)) {
    return 'Use only letters, numbers, and hyphens in your donor ID.';
  }
  if (id.startsWith('-') || id.endsWith('-')) {
    return 'Your donor ID cannot start or end with a hyphen.';
  }
  return null;
}

function mapDocToProfile(id: string, data: Record<string, unknown>): DonorProfile {
  const history = Array.isArray(data.history)
    ? data.history.filter(
        (item): item is HealthHistoryValue => typeof item === 'string' && ALLOWED_HISTORY.has(item)
      )
    : [];

  return {
    donorId: typeof data.donorId === 'string' ? data.donorId : id,
    ownerId: typeof data.ownerId === 'string' ? data.ownerId : undefined,
    name: typeof data.name === 'string' ? data.name : '',
    email: typeof data.email === 'string' ? data.email : '',
    phone: typeof data.phone === 'string' ? data.phone : '',
    dob: typeof data.dob === 'string' ? data.dob : '',
    bloodType: BLOOD_TYPES.includes(data.bloodType as BloodType)
      ? (data.bloodType as BloodType)
      : '',
    gender: ALLOWED_GENDERS.has(String(data.gender ?? ''))
      ? (String(data.gender ?? '') as GenderOption)
      : '',
    city: typeof data.city === 'string' ? data.city : '',
    postal: typeof data.postal === 'string' ? data.postal : '',
    availability: typeof data.availability === 'string' ? data.availability : '',
    donated:
      data.donated === 'yes' || data.donated === 'no' || data.donated === 'unsure'
        ? (data.donated as DonatedOption)
        : '',
    lastDonation: typeof data.lastDonation === 'string' ? data.lastDonation : '',
    weight:
      typeof data.weight === 'number' && Number.isFinite(data.weight) ? String(data.weight) : '',
    weightUnit: data.weightUnit === 'lb' ? 'lb' : ('kg' as WeightUnit),
    history,
    healthNotes: typeof data.healthNotes === 'string' ? data.healthNotes : '',
    medication:
      data.medication === 'yes' || data.medication === 'no' || data.medication === 'prefer'
        ? (data.medication as MedicationOption)
        : '',
    notes: typeof data.notes === 'string' ? data.notes : '',
    consent: data.consent === true,
    savedAt: '',
  };
}

export async function fetchOwnedDonorProfile(userId: string): Promise<DonorProfile | null> {
  try {
    const q = query(
      collection(db, DONORS_COLLECTION),
      where('ownerId', '==', userId),
      limit(1)
    );
    const snapshot = await getDocs(q);
    if (snapshot.empty) return null;
    const docSnap = snapshot.docs[0];
    return mapDocToProfile(docSnap.id, docSnap.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, DONORS_COLLECTION);
  }
}

export async function fetchDonorProfileById(customId: string): Promise<DonorProfile | null> {
  const normalizedId = normalizeCustomDonorId(customId);
  const path = `${DONORS_COLLECTION}/${normalizedId}`;
  try {
    const snapshot = await getDoc(doc(db, DONORS_COLLECTION, normalizedId));
    if (!snapshot.exists()) return null;
    return mapDocToProfile(snapshot.id, snapshot.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function checkDonorIdExists(customId: string): Promise<boolean | 'unknown'> {
  const normalizedId = normalizeCustomDonorId(customId);
  try {
    const snapshot = await getDoc(doc(db, DONORS_COLLECTION, normalizedId));
    return snapshot.exists();
  } catch {
    // If another user owns the document or rules reject missing-doc reads, fall back to create check
    return 'unknown';
  }
}

export function generateDonorIdCandidates(raw: string): string[] {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');

  const base = cleaned || 'bludbond';
  const year = String(new Date().getFullYear()).slice(-2);
  const suffixes = ['01', '02', '07', `${year}`, '99', '11', '24', 'bb'];

  const results: string[] = [];
  const seen = new Set<string>([normalizeCustomDonorId(raw)]);

  const pushCandidate = (candidate: string) => {
    const trimmed = candidate.replace(/^-+|-+$/g, '').slice(0, CUSTOM_ID_MAX).replace(/-+$/g, '');
    if (trimmed.length < CUSTOM_ID_MIN || trimmed.length > CUSTOM_ID_MAX) return;
    if (!CUSTOM_ID_PATTERN.test(trimmed)) return;
    if (seen.has(trimmed)) return;
    seen.add(trimmed);
    results.push(trimmed);
  };

  for (const suffix of suffixes) {
    const maxStemLen = CUSTOM_ID_MAX - suffix.length - 1;
    const stem = base.slice(0, Math.max(1, maxStemLen)).replace(/-+$/g, '');
    pushCandidate(`${stem}-${suffix}`);
    if (results.length >= 8) break;
  }

  for (const word of ['bond', 'care', 'donor']) {
    if (results.length >= 8) break;
    const candidate = `${base}-${word}`;
    if (candidate.length < CUSTOM_ID_MIN) {
      pushCandidate(`${candidate}-${year}01`);
    } else {
      pushCandidate(candidate);
    }
  }

  return results;
}

export async function findAvailableDonorIdSuggestions(
  raw: string,
  count = 3
): Promise<string[]> {
  const candidates = generateDonorIdCandidates(raw);
  const available: string[] = [];
  for (const candidate of candidates) {
    const status = await checkDonorIdExists(candidate);
    if (status === false) {
      available.push(candidate);
      if (available.length >= count) break;
    }
  }
  return available;
}

export async function saveDonorProfileCloud(
  userId: string,
  profile: DonorProfile,
  isExisting: boolean
): Promise<{ donorId: string }> {
  const normalizedId = normalizeCustomDonorId(profile.donorId);
  const path = `${DONORS_COLLECTION}/${normalizedId}`;
  const docRef = doc(db, DONORS_COLLECTION, normalizedId);

  const numericWeight = profile.weight.trim() === '' ? null : Number(profile.weight);
  const weightValue =
    numericWeight !== null && Number.isFinite(numericWeight) ? numericWeight : null;

  const uniqueHistory = Array.from(
    new Set(profile.history.filter((item) => ALLOWED_HISTORY.has(item)))
  ).slice(0, 6);

  try {
    if (isExisting) {
      await updateDoc(docRef, {
        name: profile.name.trim().slice(0, 120),
        email: profile.email.trim().slice(0, 160),
        phone: profile.phone.trim().slice(0, 40),
        dob: profile.dob.trim(),
        bloodType: profile.bloodType,
        gender: profile.gender,
        city: profile.city.trim().slice(0, 120),
        postal: profile.postal.trim().slice(0, 24),
        availability: profile.availability.trim().slice(0, 200),
        donated: profile.donated,
        lastDonation: profile.lastDonation.trim(),
        weight: weightValue,
        weightUnit: profile.weightUnit,
        history: uniqueHistory,
        healthNotes: profile.healthNotes.trim().slice(0, 1000),
        medication: profile.medication,
        notes: profile.notes.trim().slice(0, 1000),
        consent: true,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        donorId: normalizedId,
        ownerId: userId,
        name: profile.name.trim().slice(0, 120),
        email: profile.email.trim().slice(0, 160),
        phone: profile.phone.trim().slice(0, 40),
        dob: profile.dob.trim(),
        bloodType: profile.bloodType,
        gender: profile.gender,
        city: profile.city.trim().slice(0, 120),
        postal: profile.postal.trim().slice(0, 24),
        availability: profile.availability.trim().slice(0, 200),
        donated: profile.donated,
        lastDonation: profile.lastDonation.trim(),
        weight: weightValue,
        weightUnit: profile.weightUnit,
        history: uniqueHistory,
        healthNotes: profile.healthNotes.trim().slice(0, 1000),
        medication: profile.medication,
        notes: profile.notes.trim().slice(0, 1000),
        consent: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    return { donorId: normalizedId };
  } catch (error) {
    handleFirestoreError(error, isExisting ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteDonorProfileCloud(customId: string): Promise<void> {
  const normalizedId = normalizeCustomDonorId(customId);
  const path = `${DONORS_COLLECTION}/${normalizedId}`;
  try {
    await deleteDoc(doc(db, DONORS_COLLECTION, normalizedId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
