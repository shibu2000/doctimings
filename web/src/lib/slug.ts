const DOCTOR_PREFIX = "doc";
const CLINIC_PREFIX = "est";
const ID_TAIL = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const slugify = (value: string) =>
  value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export const stripDoctorPrefix = (name: string) => name.trim().replace(/^dr(?:\.\s*|\s+|$)/i, "").trim();

const withId = (name: string, id: string) => [slugify(name), id.toLowerCase()].filter(Boolean).join("-");

export const doctorSlug = (doctor: { id: string; fullName: string }) => withId(stripDoctorPrefix(doctor.fullName), doctor.id);

export const clinicSlug = (clinic: { id: string; name: string }) => withId(clinic.name, clinic.id);

export const specialtySlug = (specialty: string) => slugify(specialty);

const safeDecode = (value: string) => {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};

const parseSlug = (slug: string, prefix: string): string | null => {
  const value = safeDecode(slug).trim().toLowerCase();
  const marker = `${prefix}-`;
  let index = value.lastIndexOf(marker);
  while (index >= 0) {
    if (index === 0 || value[index - 1] === "-") {
      const tail = value.slice(index + marker.length);
      return ID_TAIL.test(tail) ? `${prefix}-${tail}`.toUpperCase() : null;
    }
    index = value.lastIndexOf(marker, index - 1);
  }
  return null;
};

export const parseDoctorSlug = (slug: string) => parseSlug(slug, DOCTOR_PREFIX);

export const parseClinicSlug = (slug: string) => parseSlug(slug, CLINIC_PREFIX);

export const doctorPath = (doctor: { id: string; fullName: string }) => `/doctor/${doctorSlug(doctor)}`;

export const clinicPath = (clinic: { id: string; name: string }) => `/clinic/${clinicSlug(clinic)}`;

export const townPath = (townId: string) => `/town/${encodeURIComponent(townId)}`;

export const townSpecialtyPath = (townId: string, specialty: string) => `${townPath(townId)}/${specialtySlug(specialty)}`;
