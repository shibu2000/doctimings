import type { AvailabilityStatus, Doctor, Schedule, ScheduleOverride } from "@/types";
import type { Lang } from "@/i18n/config";
import { getDictionary } from "@/i18n";
import { dayName } from "@/i18n/format";
import { timeRange } from "@/lib/formatTime";

export const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const STATUSES: AvailabilityStatus[] = ["available", "cancelled", "not_today", "no_schedule"];

export const sortDays = (days: string[]) =>
  [...new Set(days)].sort((a, b) => DAYS.indexOf(a) - DAYS.indexOf(b));

export const availabilityStatus = (doctor: Doctor): AvailabilityStatus => {
  const today = doctor.todayAvailability;
  if (today?.status && STATUSES.includes(today.status)) return today.status;
  if (today?.isAvailable) return "available";
  return doctor.schedules?.length ? "not_today" : "no_schedule";
};

export const nextSittingDay = (doctor: Doctor, lang: Lang = "en"): string | null => {
  const days = new Set((doctor.schedules ?? []).map((s) => s.dayOfWeek));
  const start = DAYS.indexOf(doctor.todayAvailability?.day ?? "");
  if (start < 0 || days.size === 0) return null;
  for (let offset = 1; offset <= 7; offset++) {
    const day = DAYS[(start + offset) % 7];
    if (!days.has(day)) continue;
    const t = getDictionary(lang).days;
    return offset === 1 ? t.tomorrow : offset === 7 ? t.nextWeek(dayName(day, lang)) : dayName(day, lang);
  }
  return null;
};

const IST = "Asia/Kolkata";

export const istDate = (date: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: IST }).format(date);
export const istDay = (date: Date) => new Intl.DateTimeFormat("en-US", { timeZone: IST, weekday: "long" }).format(date);

export const withTodayAvailability = (doctor: Doctor, at = new Date()): Doctor => {
  const establishments = doctor.affiliatedEstablishments ?? [];
  const date = istDate(at);
  const day = istDay(at);
  const schedules = (doctor.schedules ?? []).filter((s) => s.isActive !== false);
  const overrides = (doctor.overrides ?? []).filter((o) => o.date === date);
  const regular = schedules.filter((s) => s.dayOfWeek === day);
  const cancelled = new Set(overrides.filter((o) => o.overrideType === "unavailable").map((o) => o.establishmentId));
  const changed = new Map(
    overrides.filter((o) => o.overrideType === "changed" && o.newStartTime && o.newEndTime).map((o) => [o.establishmentId, o])
  );

  const sessions = new Map<string, { establishmentId: string; startTime: string; endTime: string; label: string }>();
  const add = (session: { establishmentId: string; startTime: string; endTime: string; label: string }) => {
    const key = `${session.establishmentId}|${session.startTime}|${session.endTime}`;
    if (!sessions.has(key)) sessions.set(key, session);
  };
  for (const s of regular) {
    if (cancelled.has(s.establishmentId)) continue;
    const change = changed.get(s.establishmentId);
    add(
      change
        ? { establishmentId: s.establishmentId, startTime: change.newStartTime!, endTime: change.newEndTime!, label: "Changed hours" }
        : { establishmentId: s.establishmentId, startTime: s.startTime, endTime: s.endTime, label: s.shiftName }
    );
  }
  for (const o of overrides) {
    if (o.overrideType === "additional" && o.newStartTime && o.newEndTime) {
      add({ establishmentId: o.establishmentId, startTime: o.newStartTime, endTime: o.newEndTime, label: "Extra session" });
    }
  }

  const ordered = [...sessions.values()].sort((a, b) => a.startTime.localeCompare(b.startTime) || a.endTime.localeCompare(b.endTime));
  const status: AvailabilityStatus = ordered.length
    ? "available"
    : regular.length
      ? "cancelled"
      : schedules.length
        ? "not_today"
        : "no_schedule";

  return {
    ...doctor,
    schedules,
    primaryEstablishment: doctor.primaryEstablishment ?? establishments[0] ?? null,
    todayAvailability: {
      isAvailable: ordered.length > 0,
      status,
      day,
      date,
      shifts: ordered.map((s) => {
        const place = establishments.length > 1 ? establishments.find((e) => e.id === s.establishmentId)?.name : "";
        const label = [s.label, place].filter(Boolean).join(", ");
        return label ? `${timeRange(s.startTime, s.endTime)} (${label})` : timeRange(s.startTime, s.endTime);
      }),
      note: [...new Set(overrides.map((o) => o.publicReason).filter(Boolean))].join(" · "),
    },
  };
};

export const weeklyTimings = (doctor: Doctor, establishmentId?: string, lang: Lang = "en") => {
  const all = doctor.schedules ?? [];
  const scoped = establishmentId ? all.filter((s) => s.establishmentId === establishmentId) : [];
  const schedules = scoped.length ? scoped : all;
  const groups = new Map<string, string[]>();
  for (const day of sortDays(schedules.map((s) => s.dayOfWeek))) {
    const ranges = schedules
      .filter((s) => s.dayOfWeek === day)
      .sort((a, b) => a.startTime.localeCompare(b.startTime))
      .map((s) => timeRange(s.startTime, s.endTime, lang));
    const key = [...new Set(ranges)].join(", ");
    groups.set(key, [...(groups.get(key) ?? []), dayName(day, lang, true)]);
  }
  return [...groups].map(([ranges, days]) => `${days.join(", ")} ${ranges}`).join(" · ");
};

export const sessionsByDay = (schedules: Schedule[]) =>
  DAYS.map((day) => ({
    day,
    sessions: schedules
      .filter((s) => s.dayOfWeek === day && s.isActive !== false)
      .sort((a, b) => a.startTime.localeCompare(b.startTime) || a.endTime.localeCompare(b.endTime)),
  }));

export const weeklyGroups = (schedules: Schedule[]) => {
  const groups = new Map<string, { days: string[]; sessions: Schedule[] }>();
  for (const { day, sessions } of sessionsByDay(schedules)) {
    if (!sessions.length) continue;
    const key = [...new Set(sessions.map((s) => `${s.startTime}-${s.endTime}`))].join(",");
    const group = groups.get(key);
    if (group) group.days.push(day);
    else groups.set(key, { days: [day], sessions: sessions.filter((s, i, all) => all.findIndex((o) => o.startTime === s.startTime && o.endTime === s.endTime) === i) });
  }
  return [...groups.values()];
};

export const upcomingOverrides = (overrides: ScheduleOverride[], at = new Date()) => {
  const today = istDate(at);
  return overrides.filter((o) => o.date >= today).sort((a, b) => a.date.localeCompare(b.date));
};

export const overrideSummary = (override: ScheduleOverride, lang: Lang = "en") => {
  const t = getDictionary(lang).upcoming;
  const range = override.newStartTime && override.newEndTime ? timeRange(override.newStartTime, override.newEndTime, lang) : "";
  if (override.overrideType === "unavailable") return t.notAvailable;
  if (override.overrideType === "changed") return range ? t.changedTo(range) : t.changed;
  return range ? t.extraRange(range) : t.extra;
};
