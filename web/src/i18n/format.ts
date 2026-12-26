import { INTL_LOCALE, type Lang } from "@/i18n/config";
import { getDictionary, type DayName } from "@/i18n";
import { localizeTimes } from "@/lib/formatTime";

const DISTRICTS_BN: Record<string, string> = {
  "Alipurduar": "আলিপুরদুয়ার",
  "Bankura": "বাঁকুড়া",
  "Birbhum": "বীরভূম",
  "Cooch Behar": "কোচবিহার",
  "Dakshin Dinajpur": "দক্ষিণ দিনাজপুর",
  "Darjeeling": "দার্জিলিং",
  "Hooghly": "হুগলি",
  "Howrah": "হাওড়া",
  "Jalpaiguri": "জলপাইগুড়ি",
  "Jhargram": "ঝাড়গ্রাম",
  "Kalimpong": "কালিম্পং",
  "Kolkata": "কলকাতা",
  "Malda": "মালদা",
  "Murshidabad": "মুর্শিদাবাদ",
  "Nadia": "নদিয়া",
  "North 24 Parganas": "উত্তর 24 পরগনা",
  "Paschim Bardhaman": "পশ্চিম বর্ধমান",
  "Paschim Medinipur": "পশ্চিম মেদিনীপুর",
  "Purba Bardhaman": "পূর্ব বর্ধমান",
  "Purba Medinipur": "পূর্ব মেদিনীপুর",
  "Purulia": "পুরুলিয়া",
  "South 24 Parganas": "দক্ষিণ 24 পরগনা",
  "Uttar Dinajpur": "উত্তর দিনাজপুর",
  "West Bengal": "পশ্চিমবঙ্গ",
};

const ESTABLISHMENT_TYPES_BN: Record<string, string> = {
  Pharmacy: "ওষুধের দোকান",
  Clinic: "ক্লিনিক",
  "Doctor Chamber": "ডাক্তারের চেম্বার",
  Polyclinic: "পলিক্লিনিক",
  "Diagnostic Center": "ডায়াগনস্টিক সেন্টার",
  "Nursing Home": "নার্সিংহোম",
  Hospital: "হাসপাতাল",
};

const LANGUAGES_BN: Record<string, string> = {
  Bengali: "বাংলা",
  Bangla: "বাংলা",
  English: "ইংরেজি",
  Hindi: "হিন্দি",
  Santali: "সাঁওতালি",
  Odia: "ওড়িয়া",
  Urdu: "উর্দু",
  Nepali: "নেপালি",
};

const DAY_NAMES: DayName[] = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const isDay = (value: string): value is DayName => (DAY_NAMES as string[]).includes(value);

const fromMap = (map: Record<string, string>, value: string, lang: Lang) => (lang === "bn" && value ? (map[value.trim()] ?? value) : value);

export const districtName = (district: string, lang: Lang) => fromMap(DISTRICTS_BN, district, lang);

export const establishmentTypeLabel = (type: string, lang: Lang) => fromMap(ESTABLISHMENT_TYPES_BN, type, lang);

export const languageList = (languages: string[], lang: Lang) =>
  languages.map((l) => fromMap(LANGUAGES_BN, l, lang)).join(getDictionary(lang).common.listSeparator);

export const townName = (town: { name: string; nameBn?: string | null }, lang: Lang) => (lang === "bn" && town.nameBn ? town.nameBn : town.name);

export const dayName = (day: string, lang: Lang, short = false) => {
  if (!isDay(day)) return day;
  const days = getDictionary(lang).days;
  return short ? days.short[day] : days.long[day];
};

const SHIFT_LABEL = /\(([^()]*)\)/g;

const localizeLabel = (label: string, lang: Lang) => {
  const labels = getDictionary(lang).shiftLabels;
  return label
    .split(",")
    .map((part) => {
      const key = part.trim().toLowerCase();
      return labels[key] ? part.replace(part.trim(), labels[key]) : part;
    })
    .join(",");
};

export const shiftName = (name: string, lang: Lang) => (name ? localizeLabel(name, lang) : "");

export const localizeShift = (text: string, lang: Lang) => {
  const timed = localizeTimes(text, lang);
  return lang === "en" ? timed : timed.replace(SHIFT_LABEL, (_, label: string) => `(${localizeLabel(label, lang)})`);
};

export const formatDateLabel = (date: string, lang: Lang) =>
  new Intl.DateTimeFormat(INTL_LOCALE[lang], { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));

export const relativeAge = (ms: number, lang: Lang) => {
  const live = getDictionary(lang).live;
  const minutes = Math.floor(ms / 60000);
  if (minutes < 1) return live.justNow;
  if (minutes < 60) return live.minutesAgo(minutes);
  return live.hoursAgo(Math.floor(minutes / 60));
};
