"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { MapPin, Smartphone, ChevronDown, Map } from "lucide-react";
import type { SearchLocation } from "@/types";
import { button } from "@/lib/ui";
import { AppDownloadModal } from "@/components/AppDownloadModal";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { LanguageSuggestion } from "@/components/LanguageSuggestion";
import { useI18n } from "@/i18n/client";

interface HeaderProps {
  location?: SearchLocation | null;
  locationName?: string;
  locating?: boolean;
  onOpenLocationModal?: () => void;
  onOpenAppModal?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ location = null, locationName, locating = false, onOpenLocationModal, onOpenAppModal }) => {
  const { t, href } = useI18n();
  const n = t.nav;
  const placeName = locationName ?? location?.name;
  const [appModalOpen, setAppModalOpen] = useState(false);
  const openApp = onOpenAppModal ?? (() => setAppModalOpen(true));

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-surface/95 backdrop-blur-md border-b border-border">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <Link href={href("/")} className="flex items-center gap-2.5 rounded-xl min-w-0" aria-label={n.homeAria}>
              <span className="relative size-9 rounded-xl overflow-hidden shrink-0 bg-primary-tint border border-primary-soft">
                <Image src="/icon.svg" alt="" fill className="object-contain" priority />
              </span>
              <span className="flex flex-col min-w-0">
                <span className="text-ink font-bold text-lg tracking-tight leading-tight truncate">DocTimings</span>
                <span className="text-[11px] text-muted font-medium hidden lg:block">{n.tagline}</span>
              </span>
            </Link>

            {onOpenLocationModal && (
              <div className="hidden sm:flex items-center gap-3 min-w-0">
                <span className="h-6 w-px bg-border" aria-hidden="true" />
                <button
                  type="button"
                  onClick={onOpenLocationModal}
                  className={button("ghost", "sm", "min-w-0")}
                  aria-label={n.changeLocationAria(placeName)}
                >
                  <MapPin className="size-4 text-primary shrink-0" aria-hidden="true" />
                  <span className="truncate max-w-40">{locating ? n.locating : (placeName ?? n.chooseTown)}</span>
                  <ChevronDown className="size-3.5 text-primary shrink-0" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>

          <nav aria-label={n.mainAria} className="flex items-center gap-1 sm:gap-2 shrink-0">
            <Link
              href={href("/towns")}
              className={button("ghost", "sm", "max-md:size-11 max-md:px-0 max-md:justify-center")}
              aria-label={n.allTowns}
              title={n.allTowns}
            >
              <Map className="size-4 text-primary shrink-0" aria-hidden="true" />
              <span className="hidden md:inline">{n.allTowns}</span>
            </Link>
            <LanguageSwitcher className="max-sm:px-2.5" />
            <button
              type="button"
              onClick={openApp}
              className={button("primary", "sm", "max-sm:size-11 max-sm:px-0 max-sm:justify-center")}
              aria-label={n.downloadApp}
              title={n.downloadApp}
            >
              <Smartphone className="size-4 text-primary-soft shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">{n.downloadApp}</span>
            </button>
          </nav>
        </div>
      </header>
      <LanguageSuggestion />
      {!onOpenAppModal && <AppDownloadModal isOpen={appModalOpen} onClose={() => setAppModalOpen(false)} />}
    </>
  );
};
