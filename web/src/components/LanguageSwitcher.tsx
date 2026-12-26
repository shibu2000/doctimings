"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { Languages } from "lucide-react";
import { HREFLANG, switchLangPath, type Lang } from "@/i18n/config";
import { saveLangCookie } from "@/i18n/cookie";
import { useI18n } from "@/i18n/client";
import { button } from "@/lib/ui";

export const useSwitchHref = (target: Lang) => switchLangPath(usePathname() || "/", target);

export const goToLang = (event: React.MouseEvent<HTMLAnchorElement>, target: Lang) => {
  saveLangCookie(target);
  const { search, hash } = window.location;
  const anchor = event.currentTarget;
  const base = anchor.getAttribute("href")?.split(/[?#]/)[0];
  if (base && (search || hash)) anchor.setAttribute("href", `${base}${search}${hash}`);
};

export const LanguageSwitcher: React.FC<{ className?: string }> = ({ className = "" }) => {
  const { lang, t } = useI18n();
  const target: Lang = lang === "bn" ? "en" : "bn";
  const href = useSwitchHref(target);

  return (
    <a
      href={href}
      hrefLang={HREFLANG[target]}
      lang={target}
      onClick={(event) => goToLang(event, target)}
      className={button("ghost", "sm", className)}
      aria-label={t.nav.switchAria}
      title={t.nav.switchAria}
    >
      <Languages className="size-4 text-primary max-[400px]:hidden" aria-hidden="true" />
      <span>{t.nav.switchLabel}</span>
    </a>
  );
};
