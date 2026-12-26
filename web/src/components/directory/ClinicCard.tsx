import React from "react";
import Link from "next/link";
import { Building2, MapPin, Stethoscope } from "lucide-react";
import type { Establishment } from "@/types";
import { clinicPath } from "@/lib/slug";
import { getDictionary, localePath, type Lang } from "@/i18n";
import { establishmentTypeLabel } from "@/i18n/format";

interface ClinicCardProps {
  lang: Lang;
  clinic: Establishment & { doctorCount?: number };
  headingLevel?: "h2" | "h3";
}

export const ClinicCard: React.FC<ClinicCardProps> = ({ lang, clinic, headingLevel: Heading = "h3" }) => (
  <article className="bg-surface rounded-2xl border border-border hover:border-primary/40 transition-colors p-4 flex items-start gap-3 min-w-0">
    <span className="size-10 rounded-xl bg-primary-tint text-primary flex items-center justify-center shrink-0">
      <Building2 className="size-5" aria-hidden="true" />
    </span>
    <div className="min-w-0 flex flex-col gap-0.5">
      <Heading className="text-sm font-bold text-ink leading-snug">
        <Link href={localePath(lang, clinicPath(clinic))} className="hover:text-primary-dark hover:underline underline-offset-2">
          {clinic.name}
        </Link>
      </Heading>
      {clinic.type && <span className="text-[11px] font-semibold text-primary">{establishmentTypeLabel(clinic.type, lang)}</span>}
      {clinic.address && (
        <span className="flex items-start gap-1 text-xs text-muted">
          <MapPin className="size-3.5 shrink-0 mt-px" aria-hidden="true" />
          <span className="line-clamp-2">{clinic.address}</span>
        </span>
      )}
      {clinic.doctorCount !== undefined && clinic.doctorCount > 0 && (
        <span className="flex items-center gap-1 text-xs text-ink font-medium">
          <Stethoscope className="size-3.5 text-subtle" aria-hidden="true" />
          {getDictionary(lang).common.doctorsListed(clinic.doctorCount)}
        </span>
      )}
    </div>
  </article>
);
