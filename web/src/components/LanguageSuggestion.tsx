"use client";

import React, { useState, useSyncExternalStore } from "react";
import { Languages, X } from "lucide-react";
import { HREFLANG } from "@/i18n/config";
import { getDictionary } from "@/i18n";
import { readLangCookie, saveLangCookie } from "@/i18n/cookie";
import { useI18n } from "@/i18n/client";
import { goToLang, useSwitchHref } from "@/components/LanguageSwitcher";
import { button } from "@/lib/ui";

const subscribe = () => () => undefined;

const prefersBengali = () => {
  const chosen = readLangCookie();
  if (chosen) return chosen === "bn";
  return (navigator.languages ?? [navigator.language]).some((l) => l?.toLowerCase().startsWith("bn"));
};

export const LanguageSuggestion: React.FC = () => {
  const { lang } = useI18n();
  const suggest = useSyncExternalStore(subscribe, prefersBengali, () => false);
  const [dismissed, setDismissed] = useState(false);
  const href = useSwitchHref("bn");
  if (lang !== "en" || !suggest || dismissed) return null;
  const t = getDictionary("bn").langSuggest;

  const dismiss = () => {
    saveLangCookie("en");
    setDismissed(true);
  };

  return (
    <div lang="bn" className="bg-primary-tint border-b border-primary-soft">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-1.5 flex items-center justify-between gap-3 text-sm">
        <span className="flex items-center gap-2 text-primary-dark min-w-0">
          <Languages className="size-4 shrink-0" aria-hidden="true" />
          <span className="truncate">{t.text}</span>
        </span>
        <span className="flex items-center gap-1 shrink-0">
          <a href={href} hrefLang={HREFLANG.bn} onClick={(event) => goToLang(event, "bn")} className={button("primary", "sm")}>
            {t.action}
          </a>
          <button type="button" onClick={dismiss} className={button("subtle", "icon")} aria-label={t.dismiss}>
            <X className="size-4" aria-hidden="true" />
          </button>
        </span>
      </div>
    </div>
  );
};
