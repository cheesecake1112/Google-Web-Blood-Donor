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

export const COUNTRY_CODES: readonly { code: string; label: string }[] = [
  { code: '+91', label: 'IN +91' },
  { code: '+1', label: 'US/CA +1' },
  { code: '+44', label: 'UK +44' },
  { code: '+61', label: 'AU +61' },
  { code: '+65', label: 'SG +65' },
  { code: '+971', label: 'AE +971' },
  { code: '+966', label: 'SA +966' },
  { code: '+974', label: 'QA +974' },
  { code: '+968', label: 'OM +968' },
  { code: '+965', label: 'KW +965' },
  { code: '+973', label: 'BH +973' },
  { code: '+94', label: 'LK +94' },
  { code: '+977', label: 'NP +977' },
  { code: '+880', label: 'BD +880' },
  { code: '+92', label: 'PK +92' },
  { code: '+60', label: 'MY +60' },
  { code: '+63', label: 'PH +63' },
  { code: '+62', label: 'ID +62' },
  { code: '+66', label: 'TH +66' },
  { code: '+84', label: 'VN +84' },
  { code: '+81', label: 'JP +81' },
  { code: '+82', label: 'KR +82' },
  { code: '+86', label: 'CN +86' },
  { code: '+64', label: 'NZ +64' },
  { code: '+49', label: 'DE +49' },
  { code: '+33', label: 'FR +33' },
  { code: '+39', label: 'IT +39' },
  { code: '+34', label: 'ES +34' },
  { code: '+31', label: 'NL +31' },
  { code: '+41', label: 'CH +41' },
  { code: '+46', label: 'SE +46' },
  { code: '+47', label: 'NO +47' },
  { code: '+353', label: 'IE +353' },
  { code: '+27', label: 'ZA +27' },
  { code: '+234', label: 'NG +234' },
  { code: '+254', label: 'KE +254' },
  { code: '+20', label: 'EG +20' },
  { code: '+55', label: 'BR +55' },
  { code: '+52', label: 'MX +52' },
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
