import React from "react";
import Link from "next/link";
import { ChevronRight, MapPin, Stethoscope } from "lucide-react";
import type { DirectoryTownSummary } from "@/types";
import { practitionersOf } from "@/lib/specialty";
import { townPath, townSpecialtyPath } from "@/lib/slug";
import { getDictionary, localePath, type Lang } from "@/i18n";
import { townName } from "@/i18n/format";

const TOWN_LIMIT = 12;
const SPECIALTY_LIMIT = 12;

export const HomeDirectory: React.FC<{ lang: Lang; towns: DirectoryTownSummary[] }> = ({ lang, towns }) => {
  const t = getDictionary(lang);
  const listed = towns.filter((town) => town.doctorCount > 0);
  if (!listed.length) return null;
  const topTowns = listed.slice(0, TOWN_LIMIT);
  const combos = listed
    .flatMap((town) => town.specialties.map((s) => ({ town, specialty: s.name, count: s.count })))
    .sort((a, b) => b.count - a.count || a.town.name.localeCompare(b.town.name))
    .slice(0, SPECIALTY_LIMIT);

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <section aria-labelledby="browse-towns" className="bg-surface rounded-2xl border border-border p-4 sm:p-5 flex flex-col gap-3">
        <h2 id="browse-towns" className="flex items-center gap-2 text-base font-bold text-ink">
          <MapPin className="size-4.5 text-primary" aria-hidden="true" />
          {t.homeDirectory.browseByTown}
        </h2>
        <ul className="grid grid-cols-2 gap-x-3">
          {topTowns.map((town) => (
            <li key={town.id}>
              <Link href={localePath(lang, townPath(town.id))} className="flex items-baseline justify-between gap-2 min-h-11 sm:min-h-9 py-1.5 text-sm text-ink hover:text-primary-dark group">
                <span className="font-semibold group-hover:underline underline-offset-2 truncate">{townName(town, lang)}</span>
                <span className="text-xs text-muted shrink-0">{town.doctorCount}</span>
              </Link>
            </li>
          ))}
        </ul>
        <Link href={localePath(lang, "/towns")} className="inline-flex items-center gap-1 self-start min-h-11 sm:min-h-8 text-xs font-bold text-primary-dark hover:underline underline-offset-2">
          {t.common.allTowns}
          <ChevronRight className="size-3.5" aria-hidden="true" />
        </Link>
      </section>

      {combos.length > 0 && (
        <section aria-labelledby="popular-specialties" className="bg-surface rounded-2xl border border-border p-4 sm:p-5 flex flex-col gap-3">
          <h2 id="popular-specialties" className="flex items-center gap-2 text-base font-bold text-ink">
            <Stethoscope className="size-4.5 text-primary" aria-hidden="true" />
            {t.homeDirectory.popularSpecialties}
          </h2>
          <ul className="flex flex-col">
            {combos.map(({ town, specialty, count }) => {
              const parts = t.homeDirectory.practitionersIn(practitionersOf(specialty, lang));
              return (
                <li key={`${town.id}-${specialty}`}>
                  <Link
                    href={localePath(lang, townSpecialtyPath(town.id, specialty))}
                    className="flex items-baseline justify-between gap-2 min-h-11 sm:min-h-9 py-1.5 text-sm text-ink hover:text-primary-dark group"
                  >
                    <span className="group-hover:underline underline-offset-2 truncate">
                      {parts.before}
                      <span className="font-semibold">{townName(town, lang)}</span>
                      {parts.after}
                    </span>
                    <span className="text-xs text-muted shrink-0">{count}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
};
