"use client";

import React from "react";
import Link from "next/link";
import { Building2, Clock, MapPin, Phone, ShieldCheck, ChevronRight, CalendarDays, CircleAlert, Info } from "lucide-react";
import type { Doctor } from "@/types";
import { availabilityStatus, nextSittingDay, sortDays } from "@/lib/availability";
import { AvailabilityBadge } from "@/components/AvailabilityBadge";
import { DoctorAvatar } from "@/components/DoctorAvatar";
import { LiveBadge, LiveStrip } from "@/components/LiveStatus";
import { isStale, primaryLive } from "@/lib/live";
import { useNow } from "@/hooks/useNow";
import { trackEvent } from "@/lib/api";
import { button } from "@/lib/ui";
import { ShareButton } from "@/components/ShareButton";
import { doctorPath } from "@/lib/slug";
import { specialtyLabel } from "@/lib/specialty";
import { dayName, localizeShift } from "@/i18n/format";
import { useI18n } from "@/i18n/client";
import type { Lang } from "@/i18n/config";

interface DoctorCardProps {
  doctor: Doctor;
  onSelect: (doctor: Doctor) => void;
}

const weeklySummary = (doctor: Doctor, lang: Lang) => {
  const days = sortDays((doctor.schedules ?? []).map((s) => s.dayOfWeek)).map((d) => dayName(d, lang, true));
  return days.length <= 4 ? days.join(", ") : `${days.slice(0, 3).join(", ")} +${days.length - 3}`;
};

export const DoctorCard: React.FC<DoctorCardProps> = ({ doctor, onSelect }) => {
  const { lang, t, href } = useI18n();
  const c = t.doctorCard;
  const status = availabilityStatus(doctor);
  const now = useNow();
  const live = primaryLive(doctor);
  const liveCurrent = live && !isStale(live, now) ? live : null;
  const shifts = doctor.todayAvailability?.shifts ?? [];
  const note = doctor.todayAvailability?.note ? localizeShift(doctor.todayAvailability.note, lang) : "";
  const nextDay = status === "available" ? null : nextSittingDay(doctor, lang);
  const primaryEst = doctor.primaryEstablishment;
  const dialEst = primaryEst?.phone ? primaryEst : doctor.affiliatedEstablishments?.find((e) => e.phone);
  const otherEstablishments = (doctor.affiliatedEstablishments ?? []).filter((e) => e.id !== primaryEst?.id);

  return (
    <article className="bg-surface rounded-2xl border border-border hover:border-primary/40 shadow-2xs hover:shadow-md transition-[border-color,box-shadow] duration-200 p-4 flex flex-col justify-between group min-w-0">
      <div>
        <div className="flex items-start gap-3">
          <DoctorAvatar
            name={doctor.fullName}
            photoUrl={doctor.photoUrl}
            sizes="56px"
            className="w-13 h-13 sm:w-14 sm:h-14 rounded-xl"
          />

          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1">
              <h3 className="text-base font-bold text-ink tracking-tight leading-snug group-hover:text-primary-dark transition-colors">
                <button
                  type="button"
                  onClick={() => onSelect(doctor)}
                  className="text-left cursor-pointer rounded-sm"
                >
                  {doctor.fullName}
                </button>
              </h3>
              {liveCurrent ? (
                <LiveBadge live={liveCurrent} className="shrink-0 mt-0.5" />
              ) : (
                <AvailabilityBadge status={status} className="shrink-0 mt-0.5" />
              )}
            </div>

            <p className="text-xs font-semibold text-primary leading-tight mt-0.5 line-clamp-2">
              {specialtyLabel(doctor.specialty, lang)}
              {doctor.qualifications && <span className="text-muted font-medium"> · {doctor.qualifications}</span>}
            </p>

            {(doctor.experienceYears > 0 || doctor.registrationNumber) && (
              <div className="flex flex-wrap items-center gap-x-1.5 text-[11px] text-muted mt-1">
                {doctor.experienceYears > 0 && <span>{t.common.yearsShort(doctor.experienceYears)}</span>}
                {doctor.experienceYears > 0 && doctor.registrationNumber && <span className="text-subtle">·</span>}
                {doctor.registrationNumber && (
                  <span className="inline-flex items-center gap-0.5 font-mono">
                    <ShieldCheck className="w-3 h-3 text-primary shrink-0" />
                    {doctor.registrationNumber}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="h-px bg-border my-3" />

        <div className="space-y-1.5 text-xs">
          {primaryEst && (
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0 flex-1">
                <Building2 className="w-3.5 h-3.5 text-primary shrink-0" />
                <span className="font-semibold text-ink truncate">{primaryEst.name}</span>
                {primaryEst.subDistrict && (
                  <span className="text-subtle text-[11px] shrink-0 hidden sm:inline">({primaryEst.subDistrict})</span>
                )}
              </div>
              {doctor.distanceKm !== undefined && (
                <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-primary-soft bg-primary-tint text-[11px] font-bold text-primary-dark">
                  <MapPin className="w-3 h-3" />
                  {t.common.km(doctor.distanceKm)}
                </span>
              )}
            </div>
          )}

          {live && <LiveStrip live={live} />}

          {status === "available" && shifts.length > 0 && (
            <div className="flex items-start gap-1.5 text-success-strong font-semibold pt-0.5">
              <Clock className="w-3.5 h-3.5 shrink-0 mt-px" />
              <span className="line-clamp-2">
                <span className="font-bold">{c.today}</span>
                {shifts.map((s) => localizeShift(s, lang)).join(" · ")}
              </span>
            </div>
          )}

          {status === "cancelled" && (
            <div className="flex items-start gap-1.5 text-danger-strong font-medium pt-0.5">
              <CircleAlert className="w-3.5 h-3.5 shrink-0 mt-px" />
              <span className="line-clamp-2">
                <span className="font-bold">{c.cancelledToday}</span>
                {note && <>: {note}</>}
              </span>
            </div>
          )}

          {status === "not_today" && (
            <div className="flex items-center gap-1.5 text-muted font-medium pt-0.5">
              <CalendarDays className="w-3.5 h-3.5 text-subtle shrink-0" />
              <span className="truncate">
                {c.sitsOn}
                <span className="text-ink font-semibold">{weeklySummary(doctor, lang)}</span>
              </span>
            </div>
          )}

          {status === "no_schedule" && (
            <div className="flex items-center gap-1.5 text-muted font-medium pt-0.5">
              <Info className="w-3.5 h-3.5 text-subtle shrink-0" />
              <span className="truncate">{c.timingNotListed}</span>
            </div>
          )}

          {nextDay && status !== "no_schedule" && (
            <div className="text-[11px] text-muted pl-5">
              {c.nextSitting}
              <span className="font-semibold text-ink">{nextDay}</span>
            </div>
          )}

          {note && status !== "cancelled" && (
            <div className="flex items-start gap-1.5 text-warning-strong font-medium">
              <Info className="w-3.5 h-3.5 shrink-0 mt-px" />
              <span className="line-clamp-2">{note}</span>
            </div>
          )}

          {otherEstablishments.length > 0 && (
            <p className="text-[11px] text-subtle pt-0.5 truncate">
              <span className="text-muted font-medium">{c.alsoAt}</span>
              <span className="text-primary font-medium">
                {otherEstablishments.slice(0, 2).map((e) => e.name).join(", ")}
                {otherEstablishments.length > 2 ? ` (+${otherEstablishments.length - 2})` : ""}
              </span>
            </p>
          )}

          <Link
            href={href(doctorPath(doctor))}
            className="inline-flex items-center gap-1 min-h-11 sm:min-h-8 text-[11px] font-bold text-primary-dark hover:underline underline-offset-2"
            aria-label={c.fullDetailsAria(doctor.fullName)}
          >
            {c.fullDetails}
            <ChevronRight className="size-3" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div className="flex items-center gap-2 pt-3 mt-3 border-t border-border">
        {dialEst && (
          <a
            href={`tel:${dialEst.phone}`}
            onClick={() => trackEvent("call", dialEst.id, doctor.id)}
            className={button("secondary", "sm")}
            aria-label={c.callChamberAria(dialEst.name, doctor.fullName)}
          >
            <Phone className="size-3.5 text-muted" aria-hidden="true" />
            {t.common.call}
          </a>
        )}
        <button type="button" onClick={() => onSelect(doctor)} className={button("primary", "sm", "flex-1 min-w-0")}>
          {c.viewTimings}
          <ChevronRight className="size-3.5" aria-hidden="true" />
        </button>
        <ShareButton doctor={doctor} compact />
      </div>
    </article>
  );
};

export const DoctorCardSkeleton: React.FC = () => (
  <div className="bg-surface rounded-2xl border border-border p-4 flex flex-col motion-safe:animate-pulse" aria-hidden="true">
    <div className="flex items-start gap-3">
      <div className="w-13 h-13 sm:w-14 sm:h-14 rounded-xl bg-border shrink-0" />
      <div className="flex-1 min-w-0 flex flex-col gap-2 pt-0.5">
        <div className="flex items-start justify-between gap-2">
          <div className="h-4 bg-border rounded-md w-2/3" />
          <div className="h-5 w-20 bg-canvas border border-border rounded-full shrink-0" />
        </div>
        <div className="h-3 bg-canvas rounded-md w-1/2" />
        <div className="h-3 bg-canvas rounded-md w-1/3" />
      </div>
    </div>
    <div className="h-px bg-border my-3" />
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <div className="h-3.5 bg-border rounded-md w-1/2" />
        <div className="h-5 w-14 bg-canvas rounded-full" />
      </div>
      <div className="h-3.5 bg-canvas rounded-md w-3/4" />
    </div>
    <div className="flex items-center gap-2 pt-3 mt-3 border-t border-border">
      <div className="h-11 sm:h-9 w-18 rounded-xl bg-canvas border border-border" />
      <div className="h-11 sm:h-9 flex-1 rounded-xl bg-border" />
      <div className="size-11 sm:size-9 rounded-xl bg-canvas border border-border" />
    </div>
  </div>
);
