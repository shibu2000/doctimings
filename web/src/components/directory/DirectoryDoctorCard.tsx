import React from "react";
import Link from "next/link";
import { Building2, CalendarDays, ChevronRight } from "lucide-react";
import type { Establishment, Schedule } from "@/types";
import { compactTimings } from "@/lib/directory";
import { clinicPath, doctorPath } from "@/lib/slug";
import { specialtyLabel } from "@/lib/specialty";
import { getDictionary, localePath, type Lang } from "@/i18n";
import { DoctorAvatar } from "@/components/DoctorAvatar";

interface DirectoryDoctorCardProps {
  lang: Lang;
  doctor: { id: string; fullName: string; specialty: string; qualifications?: string; photoUrl?: string };
  clinics: Establishment[];
  schedules: Schedule[];
  headingLevel?: "h2" | "h3";
}

export const DirectoryDoctorCard: React.FC<DirectoryDoctorCardProps> = ({ lang, doctor, clinics, schedules, headingLevel: Heading = "h3" }) => {
  const t = getDictionary(lang).directory;
  const timings = compactTimings(schedules, lang);
  const doctorHref = localePath(lang, doctorPath(doctor));
  return (
    <article className="bg-surface rounded-2xl border border-border hover:border-primary/40 shadow-2xs hover:shadow-md transition-[border-color,box-shadow] p-4 flex flex-col gap-3 min-w-0">
      <div className="flex items-start gap-3">
        <DoctorAvatar name={doctor.fullName} photoUrl={doctor.photoUrl} sizes="48px" className="size-12 rounded-xl" />
        <div className="min-w-0 flex-1">
          <Heading className="text-base font-bold text-ink leading-snug">
            <Link href={doctorHref} className="hover:text-primary-dark hover:underline underline-offset-2">
              {doctor.fullName}
            </Link>
          </Heading>
          <p className="text-xs font-semibold text-primary mt-0.5 line-clamp-2">
            {specialtyLabel(doctor.specialty, lang)}
            {doctor.qualifications && <span className="text-muted font-medium"> · {doctor.qualifications}</span>}
          </p>
        </div>
      </div>
      <div className="flex flex-col gap-1.5 text-xs">
        {clinics.map((clinic) => (
          <p key={clinic.id} className="flex items-center gap-1.5 min-w-0">
            <Building2 className="size-3.5 text-primary shrink-0" aria-hidden="true" />
            <Link href={localePath(lang, clinicPath(clinic))} className="font-semibold text-ink truncate hover:text-primary-dark hover:underline underline-offset-2">
              {clinic.name}
            </Link>
          </p>
        ))}
        <p className="flex items-start gap-1.5 text-muted">
          <CalendarDays className="size-3.5 text-subtle shrink-0 mt-px" aria-hidden="true" />
          <span className="line-clamp-2">{timings || t.timingNotListed}</span>
        </p>
      </div>
      <Link
        href={doctorHref}
        className="mt-auto inline-flex items-center gap-1 self-start min-h-11 sm:min-h-8 text-xs font-bold text-primary-dark hover:underline underline-offset-2"
        aria-label={t.chamberTimingsAria(doctor.fullName)}
      >
        {t.viewChamberTimings}
        <ChevronRight className="size-3.5" aria-hidden="true" />
      </Link>
    </article>
  );
};
