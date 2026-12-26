import React from "react";
import Link from "next/link";
import { Building2, Stethoscope, Users } from "lucide-react";
import type { DirectoryTownSummary, TownDirectory } from "@/types";
import { toDoctor } from "@/lib/directory";
import { practitionerOf, practitionersOf, specialtyLabel } from "@/lib/specialty";
import { absoluteUrl } from "@/lib/seo";
import { doctorPath, townPath, townSpecialtyPath } from "@/lib/slug";
import { button, chip } from "@/lib/ui";
import { getDictionary, localePath, type Lang } from "@/i18n";
import { districtName, townName } from "@/i18n/format";
import { SiteShell } from "@/components/directory/SiteShell";
import { Breadcrumbs } from "@/components/directory/Breadcrumbs";
import { JsonLd } from "@/components/directory/JsonLd";
import { SittingToday } from "@/components/directory/SittingToday";
import { DirectoryDoctorCard } from "@/components/directory/DirectoryDoctorCard";
import { ClinicCard } from "@/components/directory/ClinicCard";
import { ClaimCallout } from "@/components/directory/ClaimCallout";
import { DataNote } from "@/components/directory/DataNote";
import { EmptyState } from "@/components/EmptyState";
import { ShareButton } from "@/components/ShareButton";
import { MissingClinicButton, MissingClinicCallout } from "@/components/directory/MissingClinic";
import { listShareTarget } from "@/lib/share";

interface TownViewProps {
  lang: Lang;
  data: TownDirectory;
  towns?: DirectoryTownSummary[];
}

export const TownView: React.FC<TownViewProps> = ({ lang, data, towns }) => {
  const t = getDictionary(lang);
  const p = t.townPage;
  const href = (path: string) => localePath(lang, path);
  const { town, specialty, specialties, doctors, establishments } = data;
  const name = townName(town, lang);
  const district = districtName(town.district, lang);
  const subject = specialty ? practitionersOf(specialty, lang) : p.doctors;
  const basePath = specialty ? townSpecialtyPath(town.id, specialty) : townPath(town.id);
  const clinicById = new Map(establishments.map((e) => [e.id, e]));
  const clientDoctors = doctors.map((d) => toDoctor(d, d.establishments ?? []));
  const place = town.district && town.district !== town.name ? `${name}, ${district}` : name;
  const nearby = (towns ?? [])
    .filter((item) => item.id !== town.id && item.district === town.district)
    .filter((item) => (specialty ? item.specialties.some((s) => s.name === specialty) : item.doctorCount > 0))
    .slice(0, 8);

  const crumbs = [
    { name: t.common.home, path: href("/") },
    { name: t.common.towns, path: href("/towns") },
    { name, path: href(townPath(town.id)) },
    ...(specialty ? [{ name: specialtyLabel(specialty, lang), path: href(basePath) }] : []),
  ];

  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: p.listName(subject, name),
    url: absoluteUrl(href(basePath)),
    numberOfItems: doctors.length,
    itemListElement: doctors.map((d, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url: absoluteUrl(href(doctorPath(d))),
      name: d.fullName,
    })),
  };

  const intro = specialty
    ? doctors.length
      ? p.introSpecialty(doctors.length, practitionerOf(specialty, lang), subject, establishments.length, place)
      : p.introSpecialtyEmpty(subject, name)
    : p.intro(town.doctorCount, town.establishmentCount, place);

  return (
    <SiteShell lang={lang} towns={towns}>
      {doctors.length > 0 && <JsonLd data={itemList} />}
      <Breadcrumbs items={crumbs} label={t.directory.breadcrumbAria} />

      <header className="flex flex-col gap-2">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight text-balance">
          {p.heading(subject, name)}
          {lang === "en" && town.nameBn && (
            <span lang="bn" className="block text-base sm:text-lg font-semibold text-muted mt-1">
              {town.nameBn}
            </span>
          )}
          {lang === "bn" && town.nameBn && (
            <span lang="en" className="block text-base sm:text-lg font-semibold text-muted mt-1">
              {town.name}
            </span>
          )}
        </h1>
        <p className="text-sm text-muted max-w-2xl text-pretty">{intro}</p>
        {doctors.length > 0 && (
          <div className="pt-1">
            <ShareButton
              target={listShareTarget(lang, { heading: p.heading(subject, name), path: href(basePath), doctors })}
              label={t.share.shareList}
              placement="down"
            />
          </div>
        )}
      </header>

      {specialties.length > 0 && (
        <nav aria-label={p.specialtiesAria(name)} className="-mx-4 px-4 overflow-x-auto no-scrollbar">
          <ul className="flex items-center gap-2 w-max sm:w-auto sm:flex-wrap py-1">
            <li>
              <Link href={href(townPath(town.id))} className={chip(!specialty)} aria-current={!specialty ? "page" : undefined}>
                {p.allSpecialties}
              </Link>
            </li>
            {specialties.map((s) => (
              <li key={s.name}>
                <Link href={href(townSpecialtyPath(town.id, s.name))} className={chip(s.name === specialty)} aria-current={s.name === specialty ? "page" : undefined}>
                  {specialtyLabel(s.name, lang)} <span className={s.name === specialty ? "text-white/80" : "text-muted"}>({s.count})</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}

      {doctors.length === 0 ? (
        <EmptyState
          icon={Users}
          title={specialty ? p.emptySpecialty(subject, name) : p.empty(name)}
          actions={
            <>
              {specialty && (
                <Link href={href(townPath(town.id))} className={button("primary")}>
                  {p.allDoctorsIn(name)}
                </Link>
              )}
              <Link href={href("/towns")} className={button("secondary")}>
                {t.common.browseOtherTowns}
              </Link>
              <MissingClinicButton town={town.name} townLabel={name} />
            </>
          }
        >
          <p>{p.emptyBody}</p>
        </EmptyState>
      ) : (
        <>
          <SittingToday doctors={clientDoctors} heading={p.sittingIn(name)} emptyText={p.sittingEmpty(subject, name)} limit={12} />

          <section aria-labelledby="doctors-heading" className="flex flex-col gap-4">
            <h2 id="doctors-heading" className="flex items-center gap-2 text-lg font-bold text-ink">
              <Stethoscope className="size-5 text-primary" aria-hidden="true" />
              {p.listHeading(subject, name, doctors.length)}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {doctors.map((d) => (
                <DirectoryDoctorCard
                  key={d.id}
                  lang={lang}
                  doctor={d}
                  clinics={(d.establishments ?? []).map((e) => clinicById.get(e.id) ?? e)}
                  schedules={d.schedules}
                />
              ))}
            </div>
          </section>

          {establishments.length > 0 && (
            <section aria-labelledby="clinics-heading" className="flex flex-col gap-4">
              <h2 id="clinics-heading" className="flex items-center gap-2 text-lg font-bold text-ink">
                <Building2 className="size-5 text-primary" aria-hidden="true" />
                {p.clinicsIn(name, establishments.length)}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {establishments.map((e) => (
                  <ClinicCard key={e.id} lang={lang} clinic={e} />
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {nearby.length > 0 && (
        <section aria-labelledby="nearby-heading" className="flex flex-col gap-3">
          <h2 id="nearby-heading" className="text-base font-bold text-ink">
            {specialty ? p.otherTownsSpecialty(subject, district) : p.otherTowns(district)}
          </h2>
          <ul className="flex flex-wrap gap-2">
            {nearby.map((item) => (
              <li key={item.id}>
                <Link href={href(specialty ? townSpecialtyPath(item.id, specialty) : townPath(item.id))} className={button("soft", "sm")}>
                  {townName(item, lang)}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {doctors.length > 0 && <MissingClinicCallout town={town.name} townLabel={name} />}
      <ClaimCallout lang={lang} title={p.claimTitle} body={p.claimBody} />
      <DataNote lang={lang} />
    </SiteShell>
  );
};
