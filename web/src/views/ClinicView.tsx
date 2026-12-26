import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Building2, MapPin, Navigation, Phone, Printer, Stethoscope } from "lucide-react";
import { loadClinicPage } from "@/lib/pages";
import { toDoctor } from "@/lib/directory";
import { sessionsByDay, upcomingOverrides } from "@/lib/availability";
import { timeRange } from "@/lib/formatTime";
import { schemaSpecialties, specialtyLabel } from "@/lib/specialty";
import { absoluteUrl, clinicSchema, doctorDisplayName, mapsLink, notFoundMetadata, pageMetadata } from "@/lib/seo";
import { clinicPath, doctorPath, townPath } from "@/lib/slug";
import { button } from "@/lib/ui";
import { getDictionary, localePath, type Lang } from "@/i18n";
import { dayName, districtName, establishmentTypeLabel, townName } from "@/i18n/format";
import { SiteShell } from "@/components/directory/SiteShell";
import { Breadcrumbs } from "@/components/directory/Breadcrumbs";
import { JsonLd } from "@/components/directory/JsonLd";
import { SittingToday } from "@/components/directory/SittingToday";
import { UpcomingChanges } from "@/components/directory/UpcomingChanges";
import { ReportTimingButton } from "@/components/directory/ReportTimingButton";
import { ClaimCallout } from "@/components/directory/ClaimCallout";
import { DataNote } from "@/components/directory/DataNote";
import { TrackedLink } from "@/components/directory/TrackedLink";
import { DoctorAvatar } from "@/components/DoctorAvatar";
import { ShareButton } from "@/components/ShareButton";

export async function clinicMetadata(lang: Lang, slug: string): Promise<Metadata> {
  const t = getDictionary(lang).clinicPage;
  const data = await loadClinicPage(slug);
  if (!data) return notFoundMetadata(t.notFound);
  const { clinic } = data;
  const town = clinic.town ? townName(clinic.town, lang) : clinic.subDistrict || districtName(clinic.district, lang);
  const specialties = [...new Set(clinic.doctors.map((d) => d.specialty))]
    .slice(0, 4)
    .map((s) => specialtyLabel(s, lang))
    .join(", ");
  return pageMetadata({
    lang,
    title: t.metaTitle(clinic.name, town || undefined),
    description: t.metaDescription(clinic.name, town || undefined, clinic.doctorCount, specialties),
    path: clinicPath(clinic),
    index: clinic.doctorCount > 0,
    generatedImage: true,
  });
}

export async function ClinicView({ lang, slug }: { lang: Lang; slug: string }) {
  const data = await loadClinicPage(slug);
  if (!data) notFound();
  if (slug !== data.canonical) permanentRedirect(localePath(lang, `/clinic/${data.canonical}`));

  const t = getDictionary(lang);
  const p = t.clinicPage;
  const href = (path: string) => localePath(lang, path);
  const { clinic, index } = data;
  const path = href(clinicPath(clinic));
  const url = absoluteUrl(path);
  const town = clinic.town;
  const townLabel = town ? townName(town, lang) : undefined;
  const doctors = clinic.doctors.map((d) => ({ ...d, overrides: upcomingOverrides(d.overrides ?? []) }));
  const clientDoctors = doctors.map((d) => toDoctor(d, [clinic]));
  const specialties = [...new Set(doctors.map((d) => d.specialty).filter(Boolean))];
  const schemaValues = [...new Set(specialties.flatMap(schemaSpecialties))];

  const crumbs = [
    { name: t.common.home, path: href("/") },
    { name: t.common.towns, path: href("/towns") },
    ...(town && townLabel ? [{ name: townLabel, path: href(townPath(town.id)) }] : []),
    { name: clinic.name, path },
  ];

  const schema = {
    "@context": "https://schema.org",
    ...clinicSchema(clinic, url, {
      "@id": `${url}#clinic`,
      ...(schemaValues.length ? { medicalSpecialty: schemaValues } : {}),
    }),
  };

  return (
    <SiteShell lang={lang} towns={index?.towns}>
      <JsonLd data={schema} />
      <Breadcrumbs items={crumbs} label={t.directory.breadcrumbAria} />

      <header className="bg-surface rounded-2xl border border-border p-4 sm:p-6 flex flex-col gap-4">
        <div className="flex items-start gap-4">
          <span className="size-14 rounded-2xl bg-primary-tint text-primary flex items-center justify-center shrink-0 border border-primary-soft">
            <Building2 className="size-7" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex flex-col gap-1">
            <h1 className="text-xl sm:text-2xl font-extrabold text-ink tracking-tight leading-tight text-balance">{clinic.name}</h1>
            {clinic.type && <p className="text-sm font-semibold text-primary">{establishmentTypeLabel(clinic.type, lang)}</p>}
            {clinic.address && <p className="text-sm text-muted">{clinic.address}</p>}
            <p className="flex items-center gap-1 text-xs text-primary-dark font-medium">
              <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
              {town && townLabel ? (
                <Link href={href(townPath(town.id))} className="hover:underline underline-offset-2">
                  {townLabel}
                  {town.district && town.district !== town.name ? `, ${districtName(town.district, lang)}` : ""}
                </Link>
              ) : (
                [clinic.subDistrict, districtName(clinic.district, lang)].filter(Boolean).join(", ")
              )}
              {clinic.pinCode ? <span className="text-muted"> · {t.common.pin(clinic.pinCode)}</span> : null}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {clinic.phone && (
            <TrackedLink href={`tel:${clinic.phone}`} event="call" establishmentId={clinic.id} className={button("primary", "sm")} aria-label={t.common.callAria(clinic.name)}>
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
            className={button("secondary", "sm")}
            aria-label={t.common.directionsAria(clinic.name)}
          >
            <Navigation className="size-4" aria-hidden="true" />
            {t.common.directions}
          </TrackedLink>
          <ShareButton
            target={{
              title: clinic.name,
              text: [
                clinic.name,
                townLabel,
                t.common.doctorsListed(clinic.doctorCount),
                ...doctors.slice(0, 5).map((d) => `• ${d.fullName} — ${specialtyLabel(d.specialty, lang)}`),
                t.share.clinicCta,
              ]
                .filter(Boolean)
                .join("\n"),
              path,
              heading: t.share.clinicHeading,
              establishmentId: clinic.id,
            }}
            placement="down"
          />
          <ReportTimingButton subject={clinic.name} clinics={[{ id: clinic.id, name: clinic.name }]} variant="info" />
          {doctors.length > 0 && (
            <Link href={`${path}/poster`} prefetch={false} rel="nofollow" className={button("ghost", "sm")}>
              <Printer className="size-4" aria-hidden="true" />
              {p.poster}
            </Link>
          )}
        </div>
      </header>

      {doctors.length > 0 && <SittingToday doctors={clientDoctors} heading={p.sittingAt(clinic.name)} emptyText={p.sittingEmpty} />}

      <section aria-labelledby="doctors-heading" className="flex flex-col gap-4">
        <h2 id="doctors-heading" className="flex items-center gap-2 text-lg font-bold text-ink">
          <Stethoscope className="size-5 text-primary" aria-hidden="true" />
          {p.doctorsAt(clinic.name, clinic.doctorCount)}
        </h2>
        {doctors.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border bg-surface p-5 text-sm text-muted">{p.noDoctors}</p>
        ) : (
          <ul className="grid gap-4 md:grid-cols-2">
            {doctors.map((doctor) => {
              const days = sessionsByDay(doctor.schedules).filter((d) => d.sessions.length);
              return (
                <li key={doctor.id} className="bg-surface rounded-2xl border border-border p-4 flex flex-col gap-3 min-w-0">
                  <div className="flex items-start gap-3">
                    <DoctorAvatar name={doctor.fullName} photoUrl={doctor.photoUrl} sizes="48px" className="size-12 rounded-xl" />
                    <div className="min-w-0">
                      <h3 className="text-base font-bold text-ink leading-snug">
                        <Link href={href(doctorPath(doctor))} className="hover:text-primary-dark hover:underline underline-offset-2">
                          {doctorDisplayName(doctor.fullName)}
                        </Link>
                      </h3>
                      <p className="text-xs font-semibold text-primary">
                        {specialtyLabel(doctor.specialty, lang)}
                        {doctor.qualifications && <span className="text-muted font-medium"> · {doctor.qualifications}</span>}
                      </p>
                    </div>
                  </div>
                  {days.length ? (
                    <dl className="grid grid-cols-[5.5rem_1fr] gap-x-3 gap-y-1 text-xs">
                      {days.map(({ day, sessions }) => (
                        <div key={day} className="contents">
                          <dt className="font-semibold text-ink">{dayName(day, lang)}</dt>
                          <dd className="text-muted tabular-nums">{sessions.map((s) => timeRange(s.startTime, s.endTime, lang)).join(", ")}</dd>
                        </div>
                      ))}
                    </dl>
                  ) : (
                    <p className="text-xs text-muted">{t.directory.timingNotListed}</p>
                  )}
                  <UpcomingChanges lang={lang} overrides={doctor.overrides} />
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <ClaimCallout lang={lang} title={p.claimTitle} body={p.claimBody} />
      <DataNote lang={lang} />
    </SiteShell>
  );
}
