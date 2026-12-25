export type BloodType =
  | 'A+'
  | 'A−'
  | 'B+'
  | 'B−'
  | 'AB+'
  | 'AB−'
  | 'O+'
  | 'O−'
  | 'Not sure yet';

export type GenderOption = '' | 'Woman' | 'Man' | 'Non-binary' | 'Self-describe';

export type DistanceOption =
  | 'Within 5 miles / 8 km'
  | 'Within 10 miles / 16 km'
  | 'Within 25 miles / 40 km'
  | "I'm flexible";

export type DonatedOption = '' | 'yes' | 'no' | 'unsure';
export type WeightUnit = 'kg' | 'lb';
export type HealthHistoryValue =
  | 'heart'
  | 'blood'
  | 'diabetes'
  | 'infectious'
  | 'cancer'
  | 'none';
export type MedicationOption = '' | 'yes' | 'no' | 'prefer';

export interface DonorProfile {
  donorId: string;
  ownerId?: string;
  name: string;
  email: string;
  phone: string;
  dob: string;
  bloodType: BloodType | '';
  gender: GenderOption;
  city: string;
  postal: string;
  distance: DistanceOption;
  availability: string;
  donated: DonatedOption;
  lastDonation: string;
  weight: string;
  weightUnit: WeightUnit;
  history: HealthHistoryValue[];
  healthNotes: string;
  medication: MedicationOption;
  notes: string;
  consent: boolean;
  savedAt: string;
}
