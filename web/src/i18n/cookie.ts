import { LANG_COOKIE, LANG_COOKIE_MAX_AGE, isLang, type Lang } from "@/i18n/config";

export const readLangCookie = (): Lang | null => {
  if (typeof document === "undefined") return null;
  const value = document.cookie
    .split("; ")
    .find((part) => part.startsWith(`${LANG_COOKIE}=`))
    ?.slice(LANG_COOKIE.length + 1);
  return isLang(value) ? value : null;
};

export const saveLangCookie = (lang: Lang) => {
  document.cookie = `${LANG_COOKIE}=${lang}; path=/; max-age=${LANG_COOKIE_MAX_AGE}; samesite=lax`;
};
