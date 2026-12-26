import type { Metadata } from "next";
import Link from "next/link";
import { MapPin, WifiOff } from "lucide-react";
import { getDirectoryIndexSafe } from "@/lib/server-api";
import { groupByDistrict } from "@/lib/directory";
import { specialtyLabel } from "@/lib/specialty";
import { pageMetadata } from "@/lib/seo";
import { townPath, townSpecialtyPath } from "@/lib/slug";
import { button } from "@/lib/ui";
import { getDictionary, localePath, type Lang } from "@/i18n";
import { districtName, townName } from "@/i18n/format";
import { SiteShell } from "@/components/directory/SiteShell";
import { Breadcrumbs } from "@/components/directory/Breadcrumbs";
import { DataNote } from "@/components/directory/DataNote";
import { EmptyState } from "@/components/EmptyState";

export const townsMetadata = (lang: Lang): Metadata => {
  const t = getDictionary(lang).townsPage;
  return pageMetadata({ lang, title: t.metaTitle, description: t.metaDescription, path: "/towns" });
};

export async function TownsView({ lang }: { lang: Lang }) {
  const t = getDictionary(lang);
  const p = t.townsPage;
  const href = (path: string) => localePath(lang, path);
  const index = await getDirectoryIndexSafe();
  const towns = (index?.towns ?? []).filter((town) => town.doctorCount > 0);
  const districts = groupByDistrict(towns);

  return (
    <SiteShell lang={lang} towns={index?.towns}>
      <Breadcrumbs
        label={t.directory.breadcrumbAria}
        items={[
          { name: t.common.home, path: href("/") },
          { name: t.common.towns, path: href("/towns") },
        ]}
      />
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight">{p.heading}</h1>
        <p className="text-sm text-muted max-w-2xl text-pretty">{p.intro}</p>
      </header>

      {districts.length === 0 ? (
        <EmptyState
          icon={WifiOff}
          title={p.unavailableTitle}
          actions={
            <Link href={href("/")} className={button("primary")}>
              {t.common.searchNearYou}
            </Link>
          }
        >
          <p>{p.unavailableBody}</p>
        </EmptyState>
      ) : (
        <div className="flex flex-col gap-8">
          {districts.map(([district, items]) => (
            <section key={district} aria-labelledby={`district-${district}`} className="flex flex-col gap-3">
              <h2 id={`district-${district}`} className="text-xs font-bold uppercase tracking-wider text-primary-dark bg-primary-tint px-3 py-1.5 rounded-lg self-start">
                {districtName(district, lang)}
              </h2>
              <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {items.map((town) => {
                  const secondary = lang === "bn" ? (town.nameBn ? town.name : null) : town.nameBn;
                  return (
                    <li key={town.id} className="bg-surface rounded-2xl border border-border p-4 flex flex-col gap-2 min-w-0">
                      <h3 className="text-base font-bold text-ink">
                        <Link href={href(townPath(town.id))} className="inline-flex items-center gap-1.5 hover:text-primary-dark hover:underline underline-offset-2">
                          <MapPin className="size-4 text-primary shrink-0" aria-hidden="true" />
                          {townName(town, lang)}
                        </Link>
                        {secondary && (
                          <span lang={lang === "bn" ? "en" : "bn"} className="ml-2 text-sm font-medium text-muted">
                            {secondary}
                          </span>
                        )}
                      </h3>
                      <p className="text-xs text-muted">{p.counts(town.doctorCount, town.establishmentCount)}</p>
                      {town.specialties.length > 0 && (
                        <ul className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs">
                          {town.specialties.slice(0, 4).map((s) => (
                            <li key={s.name}>
                              <Link href={href(townSpecialtyPath(town.id, s.name))} className="inline-flex min-h-8 items-center text-primary-dark hover:underline underline-offset-2">
                                {specialtyLabel(s.name, lang)}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
      <DataNote lang={lang} />
    </SiteShell>
  );
}
