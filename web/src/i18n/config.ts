export const LANGS = ["en", "bn"] as const;

export type Lang = (typeof LANGS)[number];

export const DEFAULT_LANG: Lang = "en";

export const LANG_COOKIE = "doctimings_lang";

export const LANG_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export const HREFLANG: Record<Lang, string> = { en: "en-IN", bn: "bn-IN" };

export const OG_LOCALE: Record<Lang, string> = { en: "en_IN", bn: "bn_IN" };

export const INTL_LOCALE: Record<Lang, string> = { en: "en-IN", bn: "bn-IN-u-nu-latn" };

export const LANG_LABEL: Record<Lang, string> = { en: "English", bn: "বাংলা" };

export const isLang = (value: unknown): value is Lang => typeof value === "string" && (LANGS as readonly string[]).includes(value);

const BN_PREFIX = "/bn";

export const localePath = (lang: Lang, path: string) => {
  const clean = path.startsWith("/") ? path : `/${path}`;
  if (lang === DEFAULT_LANG) return clean;
  if (clean === "/") return BN_PREFIX;
  if (clean.startsWith("/#") || clean.startsWith("/?")) return `${BN_PREFIX}${clean.slice(1)}`;
  return `${BN_PREFIX}${clean}`;
};

export const langOfPath = (pathname: string): Lang => (pathname === BN_PREFIX || pathname.startsWith(`${BN_PREFIX}/`) ? "bn" : "en");

export const stripLang = (pathname: string) => {
  if (langOfPath(pathname) === DEFAULT_LANG) return pathname || "/";
  return pathname.slice(BN_PREFIX.length) || "/";
};

export const switchLangPath = (pathname: string, target: Lang) => localePath(target, stripLang(pathname));
