export type BloodType =
  | 'A+'
  | 'A−'
  | 'B+'
  | 'B−'
  | 'AB+'
  | 'AB−'
  | 'O+'
  | 'O−';

export type GenderOption = '' | 'Female' | 'Male' | 'Transgender';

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
