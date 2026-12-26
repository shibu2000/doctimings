import type { Doctor, Live, LiveResponse } from "@/types";
import type { Lang } from "@/i18n/config";
import { getDictionary } from "@/i18n";
import { formatTime } from "@/lib/formatTime";

const STALE_AFTER_MS = 3 * 60 * 60 * 1000;

export const liveAge = (live: Live, now: number) => Math.max(0, now - Date.parse(live.updatedAt));

export const isStale = (live: Live, now: number) => live.status !== "left" && liveAge(live, now) > STALE_AFTER_MS;

export const isInChamber = (live: Live | null, now: number) => live?.status === "arrived" && !isStale(live, now);

export const primaryLive = (doctor: Doctor): Live | null => {
  const id = doctor.primaryEstablishment?.id;
  return (id && doctor.live?.find((l) => l.establishmentId === id)) || null;
};

export const liveHeadline = (live: Live, stale: boolean, lang: Lang = "en") => {
  const t = getDictionary(lang).live;
  if (live.status === "arrived") return stale ? t.arrivedEarlier : t.arrivedNow;
  if (live.status === "left") return t.left;
  const expected = live.expectedAt ? t.expectedSuffix(formatTime(live.expectedAt, lang)) : "";
  return `${stale ? t.wasLate : t.late}${expected}`;
};

export const liveSummary = (live: Live, stale: boolean, lang: Lang = "en") => {
  const t = getDictionary(lang).live;
  return [
    liveHeadline(live, stale, lang),
    live.currentToken !== null && live.status === "arrived" && !stale ? t.servingToken(live.currentToken) : "",
    live.tokensFull ? t.tokensFullToday : "",
    live.note,
  ]
    .filter(Boolean)
    .join(". ");
};

const liveSignature = (items: Live[]) =>
  items
    .map((l) => `${l.establishmentId}|${l.updatedAt}|${l.status}|${l.currentToken}|${l.tokensFull}|${l.expectedAt}|${l.note}`)
    .sort()
    .join("\n");

export const hasLive = (doctors: Doctor[]) => doctors.some((d) => (d.live?.length ?? 0) > 0);

export const mergeLive = (doctors: Doctor[], feed: LiveResponse) => {
  const byDoctor = new Map<string, Live[]>();
  for (const item of feed.data) byDoctor.set(item.doctorId, [...(byDoctor.get(item.doctorId) ?? []), item]);

  let changed = false;
  const next = doctors.map((doctor) => {
    const listedAt = new Set((doctor.affiliatedEstablishments ?? []).map((e) => e.id));
    const sameDay = !doctor.todayAvailability?.date || doctor.todayAvailability.date === feed.date;
    const live = sameDay ? (byDoctor.get(doctor.id) ?? []).filter((l) => listedAt.has(l.establishmentId)) : [];
    if (liveSignature(doctor.live ?? []) === liveSignature(live)) return doctor;
    changed = true;
    return { ...doctor, live };
  });
  return changed ? next : doctors;
};
