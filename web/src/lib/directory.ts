import type { DirectoryDoctor, DirectoryTownSummary, Doctor, Establishment, Schedule, TownRef } from "@/types";
import type { Lang } from "@/i18n/config";
import { getDictionary } from "@/i18n";
import { dayName } from "@/i18n/format";
import { DAYS } from "@/lib/availability";
import { timeRange } from "@/lib/formatTime";

export const toDoctor = (doctor: DirectoryDoctor | Doctor, establishments: Establishment[]): Doctor => ({
  ...doctor,
  affiliatedEstablishments: establishments,
  primaryEstablishment: establishments[0] ?? null,
  schedules: (doctor.schedules ?? []).filter((s) => s.isActive !== false),
  todayAvailability: { isAvailable: false, day: "", shifts: [], note: "" },
});

export const compactTimings = (schedules: Schedule[], lang: Lang = "en") => {
  const groups = new Map<string, string[]>();
  for (const day of DAYS) {
    const ranges = [...new Set(schedules.filter((s) => s.dayOfWeek === day).sort((a, b) => a.startTime.localeCompare(b.startTime)).map((s) => timeRange(s.startTime, s.endTime, lang)))];
    if (!ranges.length) continue;
    const key = ranges.join(", ");
    groups.set(key, [...(groups.get(key) ?? []), dayName(day, lang, true)]);
  }
  const t = getDictionary(lang);
  return [...groups].map(([ranges, days]) => `${days.length === 7 ? t.days.daily : days.join(t.common.listSeparator)} ${ranges}`).join(" · ");
};

export const townLookup = (towns: DirectoryTownSummary[] | undefined) => {
  const map = new Map<string, TownRef>((towns ?? []).map((t) => [t.id, { id: t.id, name: t.name, nameBn: t.nameBn, district: t.district }]));
  return (id?: string | null) => (id ? map.get(id) : undefined);
};

export const placeLine = (clinic: Pick<Establishment, "subDistrict" | "district">) => [clinic.subDistrict, clinic.district].filter(Boolean).join(", ");

export const groupByDistrict = <T extends { district: string }>(items: T[]) => {
  const groups = new Map<string, T[]>();
  for (const item of items) groups.set(item.district || "Other", [...(groups.get(item.district || "Other") ?? []), item]);
  return [...groups].sort((a, b) => a[0].localeCompare(b[0]));
};
