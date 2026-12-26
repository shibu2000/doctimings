"use client";

import React, { useState, useSyncExternalStore } from "react";
import { Smartphone, X, Download } from "lucide-react";
import { button } from "@/lib/ui";
import { useI18n } from "@/i18n/client";

const STORAGE_KEY = "doctimings_app_banner_dismissed";

const subscribe = (onChange: () => void) => {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
};

const readDismissed = () => {
  try {
    return localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
};

interface SmartAppBannerProps {
  onOpenAppModal: () => void;
}

export const SmartAppBanner: React.FC<SmartAppBannerProps> = ({ onOpenAppModal }) => {
  const { t } = useI18n();
  const b = t.appBanner;
  const storedDismissed = useSyncExternalStore(subscribe, readDismissed, () => true);
  const [dismissed, setDismissed] = useState(false);

  if (storedDismissed || dismissed) return null;

  const dismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem(STORAGE_KEY, "1");
    } catch {}
  };

  return (
    <div className="fixed bottom-0 inset-x-0 z-30 p-2 sm:p-3 pointer-events-none">
      <aside
        aria-label={b.aria}
        className="max-w-4xl mx-auto bg-ink/95 text-white rounded-2xl p-3 sm:px-5 sm:py-3.5 shadow-2xl backdrop-blur-md border border-white/10 pointer-events-auto flex items-center justify-between gap-3 animate-slide-up"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="size-10 rounded-xl bg-primary/30 border border-primary/50 hidden min-[380px]:flex items-center justify-center text-primary-soft shrink-0">
            <Smartphone className="w-5 h-5" />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-xs sm:text-sm font-bold truncate">{b.title}</span>
            <p className="text-[11px] sm:text-xs text-white/70 truncate">
              {b.body}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button type="button" onClick={onOpenAppModal} className={button("inverse", "sm")}>
            <Download className="size-4" aria-hidden="true" />
            {b.getApp}
          </button>
          <button type="button" onClick={dismiss} className={button("inverseGhost", "icon")} aria-label={b.dismiss}>
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      </aside>
    </div>
  );
};
