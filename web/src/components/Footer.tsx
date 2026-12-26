import React from "react";
import Image from "next/image";
import Link from "next/link";
import { PhoneCall, ShieldAlert, Heart } from "lucide-react";
import { townPath } from "@/lib/slug";
import { getDictionary, localePath, type Lang } from "@/i18n";
import { districtName, townName } from "@/i18n/format";

export interface FooterTown {
  id: string;
  name: string;
  nameBn?: string | null;
  district: string;
  doctorCount: number;
}

interface FooterProps {
  lang: Lang;
  towns?: FooterTown[];
}

const FOOTER_LINK =
  "inline-flex items-center min-h-11 sm:min-h-8 -mx-2 px-2 rounded-lg text-xs hover:text-primary-soft transition-colors focus-visible:outline-white";

export const Footer: React.FC<FooterProps> = ({ lang, towns = [] }) => {
  const t = getDictionary(lang).footer;
  const popularTowns = towns.filter((t) => t.doctorCount > 0).slice(0, 6);
  const districts = [...new Set(towns.map((t) => t.district))];

  return (
    <footer className="w-full bg-ink text-white/80 pt-12 pb-28 sm:pb-24">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col gap-10">
        <div className="p-4 sm:p-5 rounded-2xl bg-white/5 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-danger/20 text-danger-soft flex items-center justify-center shrink-0 border border-danger/30">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">{t.emergencyTitle}</h2>
              <p className="text-xs text-white/60">{t.emergencySubtitle}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href="tel:108"
              className="inline-flex items-center gap-1.5 min-h-11 sm:min-h-9 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-colors focus-visible:outline-white"
            >
              <PhoneCall className="w-3.5 h-3.5 text-danger-soft" />
              <span>{t.ambulance}</span>
            </a>
            <a
              href="tel:112"
              className="inline-flex items-center gap-1.5 min-h-11 sm:min-h-9 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-colors focus-visible:outline-white"
            >
              <PhoneCall className="w-3.5 h-3.5 text-warning-soft" />
              <span>{t.national}</span>
            </a>
            <a
              href="tel:18003453261"
              className="inline-flex items-center gap-1.5 min-h-11 sm:min-h-9 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-colors focus-visible:outline-white"
            >
              <PhoneCall className="w-3.5 h-3.5 text-primary-soft" />
              <span>{t.healthHelpline}</span>
            </a>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2 flex flex-col gap-3">
            <div className="flex items-center gap-2.5">
              <div className="relative size-9 rounded-xl overflow-hidden shrink-0 bg-primary-dark border border-primary">
                <Image
                  src="/icon.svg"
                  alt=""
                  fill
                  className="object-contain"
                />
              </div>
              <span className="text-lg font-bold text-white tracking-tight">DocTimings</span>
            </div>
            <p className="text-xs text-white/60 leading-relaxed max-w-md">
              {t.about}
            </p>
          </div>

          <div className="flex flex-col gap-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-white/60">{t.popularTowns}</h2>
            <ul className="flex flex-col">
              {popularTowns.map((town) => (
                <li key={town.id}>
                  <Link href={localePath(lang, townPath(town.id))} className={`${FOOTER_LINK} text-white/60`}>
                    {t.doctorsIn(townName(town, lang), districtName(town.district, lang))}
                  </Link>
                </li>
              ))}
              <li>
                <Link href={localePath(lang, "/towns")} className={`${FOOTER_LINK} font-semibold text-primary-soft`}>
                  {getDictionary(lang).common.allTowns}
                </Link>
              </li>
            </ul>
          </div>

          <div className="flex flex-col gap-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-white/60">{t.coverage}</h2>
            <p className="text-xs text-white/60 leading-relaxed">
              {(districts.length ? districts : ["Paschim Medinipur"]).map((d) => districtName(d, lang)).join(", ")}
            </p>
            <div className="flex items-center gap-1 text-[11px] text-primary-soft mt-2">
              <Heart className="size-3.5 fill-primary-soft text-primary-soft" aria-hidden="true" />
              <span>{t.dedicated}</span>
            </div>
          </div>
        </div>

        <div className="pt-6 border-t border-white/10 text-[11px] text-white/60 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
          <span>{t.copyright(new Date().getFullYear())}</span>
          <div className="flex items-center gap-4 text-white/60">
            <Link href={localePath(lang, "/privacy")} className="inline-flex items-center min-h-11 sm:min-h-8 px-2 rounded-lg hover:text-primary-soft transition-colors focus-visible:outline-white">
              {t.privacy}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};
