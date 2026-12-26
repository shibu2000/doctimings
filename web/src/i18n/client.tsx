"use client";

import React, { createContext, useContext, useMemo } from "react";
import { DEFAULT_LANG, localePath, type Lang } from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n";

interface I18nValue {
  lang: Lang;
  t: Dictionary;
  href: (path: string) => string;
}

const I18nContext = createContext<I18nValue>({
  lang: DEFAULT_LANG,
  t: getDictionary(DEFAULT_LANG),
  href: (path) => localePath(DEFAULT_LANG, path),
});

export const I18nProvider: React.FC<{ lang: Lang; children: React.ReactNode }> = ({ lang, children }) => {
  const value = useMemo(() => ({ lang, t: getDictionary(lang), href: (path: string) => localePath(lang, path) }), [lang]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export const useI18n = () => useContext(I18nContext);
