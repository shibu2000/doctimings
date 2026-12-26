import type { Lang } from "@/i18n/config";
import { en, type Dictionary } from "@/i18n/en";
import { bn } from "@/i18n/bn";

const DICTIONARIES: Record<Lang, Dictionary> = { en, bn };

export const getDictionary = (lang: Lang): Dictionary => DICTIONARIES[lang];

export type { Dictionary, TextParts, DayName } from "@/i18n/en";
export * from "@/i18n/config";
