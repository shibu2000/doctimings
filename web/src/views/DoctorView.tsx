import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Building2, CalendarDays, Languages, MapPin, Navigation, Phone, Stethoscope } from "lucide-react";
import { loadDoctorPage } from "@/lib/pages";
import { toDoctor, compactTimings } from "@/lib/directory";
import { upcomingOverrides } from "@/lib/availability";
import { practitionerOf, practitionersOf, schemaSpecialties, specialtyLabel } from "@/lib/specialty";
import { absoluteUrl, clinicSchema, doctorDisplayName, mapsLink, notFoundMetadata, openingHours, pageMetadata, postalAddress } from "@/lib/seo";
import { clinicPath, doctorPath, townPath, townSpecialtyPath } from "@/lib/slug";
import { doctorShareText } from "@/lib/share";
import { button } from "@/lib/ui";
import { getDictionary, localePath, type Lang } from "@/i18n";
import { districtName, languageList, townName } from "@/i18n/format";
import { SiteShell } from "@/components/directory/SiteShell";
import { Breadcrumbs } from "@/components/directory/Breadcrumbs";
import { JsonLd } from "@/components/directory/JsonLd";
import { WeeklyTimetable } from "@/components/directory/WeeklyTimetable";
import { UpcomingChanges } from "@/components/directory/UpcomingChanges";
import { DoctorTodayPanel } from "@/components/directory/DoctorTodayPanel";
import { ReportTimingButton } from "@/components/directory/ReportTimingButton";
import { ClaimCallout } from "@/components/directory/ClaimCallout";
import { DataNote } from "@/components/directory/DataNote";
import { TrackedLink } from "@/components/directory/TrackedLink";
import { DoctorAvatar } from "@/components/DoctorAvatar";
import { ShareButton } from "@/components/ShareButton";

export async function doctorMetadata(lang: Lang, slug: string): Promise<Metadata> {
  const t = getDictionary(lang).doctorPage;
  const data = await loadDoctorPage(slug);
  if (!data) return notFoundMetadata(t.notFound);
  const { doctor, primaryClinic, primaryTown, schedules } = data;
  const name = doctorDisplayName(doctor.fullName);
  const place = primaryTown ? townName(primaryTown, lang) : primaryClinic ? districtName(primaryClinic.district, lang) : undefined;
  const role = practitionerOf(doctor.specialty, lang);
  const timings = primaryClinic ? compactTimings(schedules.filter((s) => s.establishmentId === primaryClinic.id), lang) : "";
  const description = [t.metaIntro(name, role, place), primaryClinic ? t.metaSits(primaryClinic.name, timings) : "", t.metaOutro].filter(Boolean).join(" ");
  return pageMetadata({
    lang,
    title: t.metaTitle(name, role, place),
    description,
    path: doctorPath(doctor),
    index: data.clinics.length > 0,
    generatedImage: true,
  });
}

export async function DoctorView({ lang, slug }: { lang: Lang; slug: string }) {
  const data = await loadDoctorPage(slug);
  if (!data) notFound();
  if (slug !== data.canonical) permanentRedirect(localePath(lang, `/doctor/${data.canonical}`));

  const t = getDictionary(lang);
  const p = t.doctorPage;
  const href = (path: string) => localePath(lang, path);
  const { doctor, clinics, townOf, primaryTown, schedules, index } = data;
  const name = doctorDisplayName(doctor.fullName);
  const path = href(doctorPath(doctor));
  const url = absoluteUrl(path);
  const upcoming = upcomingOverrides(doctor.overrides ?? []);
  const clientDoctor = toDoctor({ ...doctor, overrides: upcoming }, clinics);
  const clinicName = (id: string) => clinics.find((c) => c.id === id)?.name;
  const primaryTownName = primaryTown ? townName(primaryTown, lang) : undefined;

  const related = primaryTown
    ? (index?.doctors ?? []).filter((d) => d.id !== doctor.id && d.specialty === doctor.specialty && d.townIds.includes(primaryTown.id)).slice(0, 6)
    : [];

  const crumbs = [
    { name: t.common.home, path: href("/") },
    { name: t.common.towns, path: href("/towns") },
    ...(primaryTown && primaryTownName ? [{ name: primaryTownName, path: href(townPath(primaryTown.id)) }] : []),
    { name, path },
  ];

  const phoneClinic = clinics.find((c) => c.phone);
  const specialtiesSchema = schemaSpecialties(doctor.specialty);
  const physician = {
    "@context": "https://schema.org",
    "@type": "Physician",
    "@id": `${url}#physician`,
    name,
    url,
    ...(doctor.photoUrl?.startsWith("https://") ? { image: doctor.photoUrl } : {}),
    description: `${name}, ${p.roleIn(practitionerOf(doctor.specialty, lang), primaryTownName)}`,
    ...(specialtiesSchema.length ? { medicalSpecialty: specialtiesSchema } : {}),
    ...(doctor.languages?.length ? { knowsLanguage: doctor.languages } : {}),
    ...(clinics[0] ? { address: postalAddress(clinics[0]) } : {}),
    ...(phoneClinic ? { telephone: phoneClinic.phone } : {}),
    ...(schedules.length ? { openingHoursSpecification: openingHours(schedules) } : {}),
    location: clinics.map((c) => clinicSchema(c, absoluteUrl(href(clinicPath(c))))),
  };

  return (
    <SiteShell lang={lang} towns={index?.towns}>
      <JsonLd data={physician} />
      <Breadcrumbs items={crumbs} label={t.directory.breadcrumbAria} />

      <div className="grid gap-6 lg:grid-cols-3 lg:items-start">
        <div className="lg:col-span-2 flex flex-col gap-6 min-w-0">
          <header className="bg-surface rounded-2xl border border-border p-4 sm:p-6 flex flex-col gap-4">
            <div className="flex items-start gap-4">
              <DoctorAvatar name={doctor.fullName} photoUrl={doctor.photoUrl} sizes="80px" className="size-16 sm:size-20 rounded-2xl" textClassName="text-2xl" />
              <div className="min-w-0 flex flex-col gap-1">
                <h1 className="text-xl sm:text-2xl font-extrabold text-ink tracking-tight leading-tight text-balance">{name}</h1>
                <p className="text-sm font-semibold text-primary flex items-center gap-1.5">
                  <Stethoscope className="size-4 shrink-0" aria-hidden="true" />
                  {specialtyLabel(doctor.specialty, lang)}
                  {primaryTownName && <span className="text-muted font-medium">· {primaryTownName}</span>}
                </p>
                {doctor.qualifications && <p className="text-sm text-muted">{doctor.qualifications}</p>}
                <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted">
                  {doctor.experienceYears > 0 && <span>{t.common.yearsExperience(doctor.experienceYears)}</span>}
                  {doctor.languages?.length > 0 && (
                    <span className="inline-flex items-center gap-1">
                      <Languages className="size-3.5" aria-hidden="true" />
                      {t.common.speaks(languageList(doctor.languages, lang))}
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <ShareButton
                target={{
                  title: name,
                  text: doctorShareText(clientDoctor, lang),
                  path,
                  heading: t.share.doctorHeading,
                  establishmentId: clinics[0]?.id,
                  doctorId: doctor.id,
                }}
                placement="down"
              />
              <ReportTimingButton doctorId={doctor.id} subject={name} clinics={clinics.map((c) => ({ id: c.id, name: c.name }))} />
            </div>
          </header>

          <section aria-labelledby="chambers-heading" className="flex flex-col gap-4">
            <h2 id="chambers-heading" className="flex items-center gap-2 text-lg font-bold text-ink">
              <CalendarDays className="size-5 text-primary" aria-hidden="true" />
              {p.chambers}
            </h2>
            {clinics.length === 0 && <p className="rounded-2xl border border-dashed border-border bg-surface p-5 text-sm text-muted">{p.noChamber}</p>}
            {clinics.map((clinic) => {
              const town = townOf(clinic);
              const clinicSchedules = schedules.filter((s) => s.establishmentId === clinic.id);
              const clinicChanges = upcoming.filter((o) => o.establishmentId === clinic.id);
              return (
                <article key={clinic.id} aria-labelledby={`clinic-${clinic.id}`} className="bg-surface rounded-2xl border border-border p-4 sm:p-5 flex flex-col gap-4">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="min-w-0 flex flex-col gap-1">
                      <h3 id={`clinic-${clinic.id}`} className="flex items-start gap-2 text-base font-bold text-ink">
                        <Building2 className="size-4.5 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                        <Link href={href(clinicPath(clinic))} className="hover:text-primary-dark hover:underline underline-offset-2">
                          {clinic.name}
                        </Link>
                      </h3>
                      {clinic.address && <p className="text-sm text-muted pl-6.5">{clinic.address}</p>}
                      <p className="flex items-center gap-1 text-xs text-primary-dark font-medium pl-6.5">
                        <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                        {town ? (
                          <Link href={href(townPath(town.id))} className="hover:underline underline-offset-2">
                            {townName(town, lang)}
                            {town.district && town.district !== town.name ? `, ${districtName(town.district, lang)}` : ""}
                          </Link>
                        ) : (
                          [clinic.subDistrict, districtName(clinic.district, lang)].filter(Boolean).join(", ")
                        )}
                        {clinic.pinCode ? <span className="text-muted"> · {t.common.pin(clinic.pinCode)}</span> : null}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2 shrink-0">
                      {clinic.phone && (
                        <TrackedLink
                          href={`tel:${clinic.phone}`}
                          event="call"
                          establishmentId={clinic.id}
                          doctorId={doctor.id}
                          className={button("primary", "sm")}
                          aria-label={t.common.callAria(clinic.name)}
                        >
                          <Phone className="size-4" aria-hidden="true" />
                          {t.common.callClinic}
                        </TrackedLink>
                      )}
                      <TrackedLink
                        href={mapsLink(clinic)}
                        target="_blank"
                        rel="noopener noreferrer"
                        event="directions"
                        establishmentId={clinic.id}
                        doctorId={doctor.id}
                        className={button("secondary", "sm")}
                        aria-label={t.common.directionsAria(clinic.name)}
                      >
                        <Navigation className="size-4" aria-hidden="true" />
                        {t.common.directions}
                      </TrackedLink>
                    </div>
                  </div>
                  <WeeklyTimetable lang={lang} schedules={clinicSchedules} caption={t.weekly.caption(name, clinic.name)} />
                  <UpcomingChanges lang={lang} overrides={clinicChanges} />
                </article>
              );
            })}
          </section>
        </div>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-20" aria-label={p.asideAria}>
          {clinics.length > 0 && <DoctorTodayPanel doctor={clientDoctor} />}
          {upcoming.length > 0 && clinics.length > 1 && (
            <div className="bg-surface rounded-2xl border border-border p-4">
              <UpcomingChanges lang={lang} overrides={upcoming} placeName={clinicName} />
            </div>
          )}
          {related.length > 0 && primaryTown && primaryTownName && (
            <section aria-labelledby="related-heading" className="bg-surface rounded-2xl border border-border p-4 flex flex-col gap-2">
              <h2 id="related-heading" className="text-sm font-bold text-ink">
                {p.moreIn(practitionersOf(doctor.specialty, lang), primaryTownName)}
              </h2>
              <ul className="flex flex-col">
                {related.map((d) => (
                  <li key={d.id}>
                    <Link href={href(doctorPath(d))} className="flex items-center min-h-11 sm:min-h-9 text-sm text-primary-dark hover:underline underline-offset-2">
                      {d.fullName}
                    </Link>
                  </li>
                ))}
              </ul>
              <Link href={href(townSpecialtyPath(primaryTown.id, doctor.specialty))} className={button("soft", "sm", "self-start")}>
                {p.seeAllIn(primaryTownName)}
              </Link>
            </section>
          )}
        </aside>
      </div>

      <ClaimCallout lang={lang} title={p.claimTitle} body={p.claimBody} />
      <DataNote lang={lang} />
    </SiteShell>
  );
}
