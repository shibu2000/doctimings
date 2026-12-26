export const SPECIALTIES = [
  'General Medicine',
  'Pediatrics',
  'Gynecology & Obstetrics',
  'Dermatology',
  'Orthopedics',
  'Cardiology',
  'ENT',
  'Ophthalmology',
  'Dentistry',
  'General Surgery',
  'Pulmonology',
  'Gastroenterology',
  'Neurology',
  'Psychiatry',
  'Urology',
  'Nephrology',
  'Endocrinology',
  'Endocrinology & Diabetology',
  'Diabetology',
  'Oncology',
] as const;

export type Specialty = (typeof SPECIALTIES)[number];
