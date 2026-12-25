import type {
  BloodType,
  DistanceOption,
  GenderOption,
  HealthHistoryValue,
} from '../types/donor';

export const APP_ID = 'blud-bond';
export const APP_DISPLAY_NAME = 'blud bond.';

export const BLOOD_TYPES: readonly BloodType[] = [
  'A+',
  'A−',
  'B+',
  'B−',
  'AB+',
  'AB−',
  'O+',
  'O−',
  'Not sure yet',
];

export const GENDER_OPTIONS: readonly { value: GenderOption; label: string }[] = [
  { value: '', label: 'Prefer not to say' },
  { value: 'Woman', label: 'Woman' },
  { value: 'Man', label: 'Man' },
  { value: 'Non-binary', label: 'Non-binary' },
  { value: 'Self-describe', label: 'Self-describe' },
];

export const DISTANCE_OPTIONS: readonly DistanceOption[] = [
  'Within 5 miles / 8 km',
  'Within 10 miles / 16 km',
  'Within 25 miles / 40 km',
  "I'm flexible",
];

export const HEALTH_HISTORY_OPTIONS: readonly { value: HealthHistoryValue; label: string }[] = [
  { value: 'heart', label: 'Heart or blood pressure condition' },
  { value: 'blood', label: 'Blood, bleeding, or clotting condition' },
  { value: 'diabetes', label: 'Diabetes or endocrine condition' },
  { value: 'infectious', label: 'Infectious disease or recent infection' },
  { value: 'cancer', label: 'Cancer or serious ongoing condition' },
  { value: 'none', label: 'None of these / prefer to discuss privately' },
];

export const IMPACT_STATS = [
  { value: '1 in 7', label: 'hospital patients may need blood' },
  { value: '3 lives', label: 'can be helped by one donation' },
  { value: '10 minutes', label: 'to start making a difference' },
] as const;

export const HOW_STEPS = [
  {
    number: '01',
    icon: '✎',
    titleLine1: 'Tell us a little',
    titleLine2: 'about you',
    description:
      'Share your blood group, area, and a few health screening answers in a private, thoughtful form.',
    actionLabel: 'Start your profile',
    opensForm: true,
    href: '#',
    highlight: false,
  },
  {
    number: '02',
    icon: '♡',
    titleLine1: 'We find a',
    titleLine2: 'good match',
    description:
      "When there's a request that fits, you'll get the details. You always choose whether you're available.",
    actionLabel: 'See how matching works',
    opensForm: false,
    href: '#safety',
    highlight: true,
  },
  {
    number: '03',
    icon: '✳',
    titleLine1: 'Show up.',
    titleLine2: 'Change a day.',
    description:
      'A donation appointment is guided by trained professionals, who make the final eligibility decision.',
    actionLabel: 'Know what to expect',
    opensForm: false,
    href: '#safety',
    highlight: false,
  },
] as const;
