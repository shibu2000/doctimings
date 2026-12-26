export const SITE_URL = ((import.meta.env.VITE_SITE_URL as string | undefined)?.trim() || 'https://doctimings.vercel.app').replace(/\/+$/, '');

type Named = { id: string; name: string };
type NamedDoctor = { id: string; fullName: string };

export interface Listable {
  isActive: boolean;
  verificationStatus: string;
}

export const slugify = (value: string) =>
  value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const stripDoctorPrefix = (name: string) => name.trim().replace(/^dr\.?(\s+|$)/i, '').trim();

const withId = (name: string, id: string) => [slugify(name), id.toLowerCase()].filter(Boolean).join('-');

export const doctorSlug = (doctor: NamedDoctor) => withId(stripDoctorPrefix(doctor.fullName), doctor.id);

export const establishmentSlug = (establishment: Named) => withId(establishment.name, establishment.id);

export const doctorUrl = (doctor: NamedDoctor) => `${SITE_URL}/doctor/${doctorSlug(doctor)}`;

export const clinicUrl = (establishment: Named) => `${SITE_URL}/clinic/${establishmentSlug(establishment)}`;

export const posterUrl = (establishment: Named) => `${clinicUrl(establishment)}/poster`;

export type ListingKind = 'doctor' | 'establishment';

export const isPubliclyVisible = (record: Listable, kind: ListingKind) =>
  record.isActive && (kind === 'establishment' || record.verificationStatus !== 'Needs Review');

export const hiddenReason = (record: Listable, kind: ListingKind) => {
  if (!record.isActive) return 'Inactive, so it has no public page.';
  if (kind === 'doctor' && record.verificationStatus === 'Needs Review') return 'Needs review, so its public page is hidden.';
  return null;
};
