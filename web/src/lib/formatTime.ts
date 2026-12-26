import type { Lang } from "@/i18n/config";

const TIME_PATTERN = /\b(\d{1,2}):(\d{2})(?::\d{2})?(?:\s*([AaPp][Mm]))?\b/g;

const toHours24 = (hours: number, meridiem?: string) => {
  if (!meridiem) return hours;
  const pm = meridiem.toLowerCase() === "pm";
  if (hours === 12) return pm ? 12 : 0;
  return pm ? hours + 12 : hours;
};

const bengaliPeriod = (hours: number) => {
  if (hours >= 4 && hours < 12) return "সকাল";
  if (hours >= 12 && hours < 16) return "দুপুর";
  if (hours >= 16 && hours < 18) return "বিকেল";
  if (hours >= 18 && hours < 20) return "সন্ধ্যা";
  return "রাত";
};

const render = (hours: number, minutes: number, lang: Lang) => {
  const display = hours % 12 === 0 ? 12 : hours % 12;
  const mm = String(minutes).padStart(2, "0");
  return lang === "bn" ? `${bengaliPeriod(hours)} ${display}:${mm}` : `${display}:${mm} ${hours >= 12 ? "PM" : "AM"}`;
};

const convert = (match: string, h: string, m: string, meridiem: string | undefined, lang: Lang) => {
  const raw = parseInt(h, 10);
  const minutes = parseInt(m, 10);
  if (Number.isNaN(raw) || Number.isNaN(minutes) || minutes > 59 || raw > (meridiem ? 12 : 23)) return match;
  return render(toHours24(raw, meridiem), minutes, lang);
};

export const formatTime = (value: string, lang: Lang = "en") => {
  if (!value) return "";
  const trimmed = value.trim();
  const match = /^(\d{1,2}):(\d{2})(?::\d{2})?(?:\s*([AaPp][Mm]))?$/.exec(trimmed);
  return match ? convert(trimmed, match[1], match[2], match[3], lang) : trimmed;
};

export const localizeTimes = (text: string, lang: Lang = "en") =>
  text ? text.replace(TIME_PATTERN, (match, h: string, m: string, meridiem?: string) => convert(match, h, m, meridiem, lang)) : "";

export const timeRange = (start: string, end: string, lang: Lang = "en") => `${formatTime(start, lang)} – ${formatTime(end, lang)}`;
