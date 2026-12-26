import { cache } from "react";
import type { Establishment, TownRef } from "@/types";
import { getClinicDirectory, getDirectoryIndexSafe, getDoctorProfile } from "@/lib/server-api";
import { townLookup } from "@/lib/directory";
import { clinicSlug, doctorSlug, parseClinicSlug, parseDoctorSlug } from "@/lib/slug";

const fallbackTown = (clinic: Establishment): TownRef | undefined => {
  const name = clinic.subDistrict || clinic.district;
  return name && clinic.townId ? { id: clinic.townId, name, nameBn: null, district: clinic.district } : undefined;
};

export const loadDoctorPage = cache(async (slug: string) => {
  const id = parseDoctorSlug(slug);
  if (!id) return null;
  const [doctor, index] = await Promise.all([getDoctorProfile(id), getDirectoryIndexSafe()]);
  if (!doctor) return null;
  const lookup = townLookup(index?.towns);
  const clinics = doctor.affiliatedEstablishments ?? [];
  const townOf = (clinic: Establishment) => lookup(clinic.townId) ?? fallbackTown(clinic);
  const primaryClinic = clinics[0];
  return {
    doctor,
    index,
    clinics,
    townOf,
    primaryClinic,
    primaryTown: primaryClinic ? townOf(primaryClinic) : undefined,
    schedules: (doctor.schedules ?? []).filter((s) => s.isActive !== false),
    canonical: doctorSlug(doctor),
  };
});

export const loadClinicPage = cache(async (slug: string) => {
  const id = parseClinicSlug(slug);
  if (!id) return null;
  const [clinic, index] = await Promise.all([getClinicDirectory(id), getDirectoryIndexSafe()]);
  if (!clinic) return null;
  return { clinic, index, canonical: clinicSlug(clinic) };
});
