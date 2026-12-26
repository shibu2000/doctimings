import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { ArrowLeft, Phone } from "lucide-react";
import { loadClinicPage } from "@/lib/pages";
import { weeklyGroups } from "@/lib/availability";
import { timeRange } from "@/lib/formatTime";
import { specialtyLabel } from "@/lib/specialty";
import { absoluteUrl, doctorDisplayName, notFoundMetadata } from "@/lib/seo";
import { clinicPath } from "@/lib/slug";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { button } from "@/lib/ui";
import { getDictionary, localePath, type Lang } from "@/i18n";
import { dayName, districtName, establishmentTypeLabel, townName } from "@/i18n/format";
import { QrCode } from "@/components/directory/QrCode";
import { PrintButton } from "@/components/directory/PrintButton";

const EN = getDictionary("en").poster;
const BN = getDictionary("bn").poster;

const Bilingual: React.FC<{ en: string; bn: string; className?: string; separator?: string }> = ({ en, bn, className, separator = " · " }) =>
  en === bn ? (
    <span className={className}>{en}</span>
  ) : (
    <span className={className}>
      <span lang="bn">{bn}</span>
      {separator}
      <span lang="en">{en}</span>
    </span>
  );

const shortUrl = (lang: Lang, id: string) => `${new URL(SITE_URL).host}${localePath(lang, `/clinic/${id.toLowerCase()}`)}`;

export async function posterMetadata(lang: Lang, slug: string): Promise<Metadata> {
  const data = await loadClinicPage(slug);
  if (!data) return notFoundMetadata(getDictionary(lang).clinicPage.notFound);
  return {
    title: getDictionary(lang).poster.metaTitle(data.clinic.name),
    robots: { index: false, follow: false },
  };
}

export async function PosterView({ lang, slug }: { lang: Lang; slug: string }) {
  const data = await loadClinicPage(slug);
  if (!data) notFound();
  if (slug !== data.canonical) permanentRedirect(localePath(lang, `/clinic/${data.canonical}/poster`));

  const t = getDictionary(lang).poster;
  const { clinic } = data;
  const pagePath = localePath(lang, clinicPath(clinic));
  const pageUrl = absoluteUrl(pagePath);
  const town = clinic.town;
  const place = (l: Lang) =>
    [town ? townName(town, l) : clinic.subDistrict, districtName(town?.district ?? clinic.district, l)]
      .filter((part, index, all) => part && all.indexOf(part) === index)
      .join(", ");
  const doctors = clinic.doctors.map((doctor) => ({ doctor, groups: weeklyGroups(doctor.schedules ?? []) }));
  const dense = doctors.length > 8;

  return (
    <main className="flex-1 w-full py-6 px-4 flex flex-col items-center gap-5 print:p-0 print:block">
      <div className="w-full max-w-[210mm] flex flex-col gap-3 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link href={pagePath} className={button("secondary", "sm")}>
            <ArrowLeft className="size-4" aria-hidden="true" />
            {t.back}
          </Link>
          <PrintButton label={t.print} />
        </div>
        <p className="text-xs text-muted">{t.hint}</p>
      </div>

      <div className="w-full max-w-[210mm] overflow-x-auto print:overflow-visible print:max-w-none">
        <article className="w-[210mm] min-h-[297mm] bg-white text-black shadow-lg border border-border p-[12mm] flex flex-col gap-[6mm] print:w-auto print:min-h-0 print:shadow-none print:border-0 print:p-0">
          <header className="flex flex-col gap-[2mm] border-b-4 border-primary pb-[4mm]">
            <p className="text-[13pt] font-bold text-primary">
              <Bilingual en={EN.heading} bn={BN.heading} separator=" / " />
            </p>
            <h1 className="text-[26pt] leading-tight font-extrabold tracking-tight">{clinic.name}</h1>
            <p className="text-[11pt] text-neutral-700">
              {clinic.type && (
                <>
                  <Bilingual en={establishmentTypeLabel(clinic.type, "en")} bn={establishmentTypeLabel(clinic.type, "bn")} />
                  {" · "}
                </>
              )}
              <Bilingual en={place("en")} bn={place("bn")} />
            </p>
            {clinic.address && <p className="text-[10pt] text-neutral-600">{clinic.address}</p>}
          </header>

          {doctors.length === 0 ? (
            <p className="text-[12pt]">
              <Bilingual en={EN.noDoctors} bn={BN.noDoctors} separator=" / " />
            </p>
          ) : (
            <ul className={`grid grid-cols-2 gap-x-[6mm] ${dense ? "gap-y-[3mm]" : "gap-y-[5mm]"}`}>
              {doctors.map(({ doctor, groups }) => (
                <li key={doctor.id} className="break-inside-avoid border-l-4 border-primary-soft pl-[3mm] flex flex-col gap-[1mm]">
                  <h2 className={`${dense ? "text-[12pt]" : "text-[14pt]"} font-bold leading-snug`}>{doctorDisplayName(doctor.fullName)}</h2>
                  <p className="text-[10pt] font-semibold text-primary-dark">
                    <Bilingual en={specialtyLabel(doctor.specialty, "en")} bn={specialtyLabel(doctor.specialty, "bn")} />
                  </p>
                  {groups.length ? (
                    <dl className={`${dense ? "text-[9pt]" : "text-[10pt]"} grid grid-cols-[auto_1fr] gap-x-[3mm] gap-y-[0.5mm]`}>
                      {groups.map(({ days, sessions }) => (
                        <div key={days.join()} className="contents">
                          <dt className="font-semibold">
                            <span lang="bn">{days.map((d) => dayName(d, "bn", true)).join(", ")}</span>
                            <span className="block text-neutral-600 font-medium" lang="en">
                              {days.map((d) => dayName(d, "en", true)).join(", ")}
                            </span>
                          </dt>
                          <dd className="tabular-nums">{sessions.map((s) => timeRange(s.startTime, s.endTime, "en")).join(", ")}</dd>
                        </div>
                      ))}
                    </dl>
                  ) : (
                    <p className="text-[9pt] text-neutral-600">
                      <Bilingual en={EN.noTimings} bn={BN.noTimings} separator=" / " />
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}

          <footer className="mt-auto break-inside-avoid border-t-2 border-neutral-300 pt-[5mm] flex items-center gap-[6mm]">
            <QrCode value={pageUrl} label={`${EN.scan}: ${pageUrl}`} className="size-[38mm] shrink-0" />
            <div className="flex flex-col gap-[2mm] min-w-0">
              <p className="text-[12pt] font-bold">
                <span lang="bn" className="block">
                  {BN.scan}
                </span>
                <span lang="en" className="block">
                  {EN.scan}
                </span>
              </p>
              <p className="text-[12pt] font-bold text-primary-dark break-all">{shortUrl(lang, clinic.id)}</p>
              {clinic.phone && (
                <p className="flex items-center gap-[2mm] text-[11pt]">
                  <Phone className="size-[4mm]" aria-hidden="true" />
                  <Bilingual en={EN.call} bn={BN.call} separator=" / " />
                  <span className="font-bold tabular-nums">{clinic.phone}</span>
                </p>
              )}
              <p className="text-[9pt] text-neutral-600">
                <span lang="bn" className="block">
                  {BN.note}
                </span>
                <span lang="en" className="block">
                  {EN.note}
                </span>
              </p>
              <p className="text-[9pt] font-bold text-primary">{SITE_NAME}</p>
            </div>
          </footer>
        </article>
      </div>
    </main>
  );
}
