import type { Doctor } from "@/types";
import { localePath, type Lang } from "@/i18n/config";
import { getDictionary } from "@/i18n";
import { districtName } from "@/i18n/format";
import { weeklyTimings } from "@/lib/availability";
import { specialtyLabel } from "@/lib/specialty";
import { doctorPath } from "@/lib/slug";

export interface ShareTarget {
  title: string;
  text: string;
  path: string;
  heading: string;
  establishmentId?: string;
  doctorId?: string;
}

export const shareUrl = (path: string) => new URL(path, process.env.NEXT_PUBLIC_SITE_URL || window.location.origin).toString();

export const doctorShareUrl = (doctor: Pick<Doctor, "id" | "fullName">, lang: Lang = "en") => shareUrl(localePath(lang, doctorPath(doctor)));

export const doctorShareText = (doctor: Doctor, lang: Lang = "en") => {
  const t = getDictionary(lang).share;
  const chamber = doctor.primaryEstablishment ?? doctor.affiliatedEstablishments?.[0];
  const place = chamber ? [chamber.name, chamber.subDistrict || districtName(chamber.district, lang)].filter(Boolean).join(", ") : "";
  const timings = weeklyTimings(doctor, chamber?.id, lang);
  return [doctor.fullName, specialtyLabel(doctor.specialty, lang), place && t.chamber(place), timings && t.timings(timings), t.doctorCta]
    .filter(Boolean)
    .join("\n");
};

export const doctorShareTarget = (doctor: Doctor, lang: Lang = "en"): ShareTarget => ({
  title: doctor.fullName,
  text: doctorShareText(doctor, lang),
  path: localePath(lang, doctorPath(doctor)),
  heading: getDictionary(lang).share.doctorHeading,
  establishmentId: doctor.primaryEstablishment?.id ?? doctor.affiliatedEstablishments?.[0]?.id,
  doctorId: doctor.id,
});

export const listShareTarget = (
  lang: Lang,
  { heading, path, doctors }: { heading: string; path: string; doctors: Pick<Doctor, "fullName" | "specialty">[] }
): ShareTarget => {
  const t = getDictionary(lang).share;
  const top = doctors.slice(0, 5).map((d, index) => `${index + 1}. ${d.fullName} — ${specialtyLabel(d.specialty, lang)}`);
  const rest = doctors.length - top.length;
  return {
    title: heading,
    text: [t.listIntro(heading), ...top, rest > 0 && t.listMore(rest), t.listCta].filter(Boolean).join("\n"),
    path,
    heading: t.listHeading,
  };
};

export const whatsappShareLink = (text: string, url: string) => `https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`;

export const canNativeShare = () => typeof navigator !== "undefined" && typeof navigator.share === "function";
