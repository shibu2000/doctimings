import { loadClinicPage, loadDoctorPage } from "@/lib/pages";
import { compactTimings } from "@/lib/directory";
import { doctorDisplayName } from "@/lib/seo";
import { ogCard } from "@/lib/og";

export async function doctorOgImage(slug: string) {
  const data = await loadDoctorPage(slug).catch(() => null);
  if (!data) return ogCard({ eyebrow: "Doctor", title: "Doctor chamber timings", subtitle: "West Bengal towns" });
  const { doctor, primaryClinic, primaryTown, schedules } = data;
  const timings = primaryClinic ? compactTimings(schedules.filter((s) => s.establishmentId === primaryClinic.id)) : "";
  return ogCard({
    eyebrow: "Doctor timings",
    title: doctorDisplayName(doctor.fullName),
    subtitle: [doctor.specialty, primaryTown?.name].filter(Boolean).join(" · "),
    lines: [primaryClinic?.name ?? "", timings],
  });
}

export async function clinicOgImage(slug: string) {
  const data = await loadClinicPage(slug).catch(() => null);
  if (!data) return ogCard({ eyebrow: "Clinic", title: "Clinic doctor list", subtitle: "West Bengal towns" });
  const { clinic } = data;
  const specialties = [...new Set(clinic.doctors.map((d) => d.specialty).filter(Boolean))].slice(0, 3).join(", ");
  return ogCard({
    eyebrow: clinic.type || "Clinic",
    title: clinic.name,
    subtitle: [clinic.town?.name, clinic.town?.district].filter(Boolean).join(", "),
    lines: [`${clinic.doctorCount} ${clinic.doctorCount === 1 ? "doctor" : "doctors"} listed`, specialties],
  });
}
