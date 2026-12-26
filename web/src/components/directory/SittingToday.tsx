"use client";

import React from "react";
import Link from "next/link";
import { CalendarCheck, Clock } from "lucide-react";
import type { Doctor } from "@/types";
import { availabilityStatus } from "@/lib/availability";
import { specialtyLabel } from "@/lib/specialty";
import { dayName, localizeShift } from "@/i18n/format";
import { useI18n } from "@/i18n/client";
import { isStale } from "@/lib/live";
import { doctorPath } from "@/lib/slug";
import { LiveBadge } from "@/components/LiveStatus";
import { AvailabilityBadge } from "@/components/AvailabilityBadge";
import { useTodayDoctors } from "@/hooks/useTodayDoctors";

interface SittingTodayProps {
  doctors: Doctor[];
  heading: string;
  emptyText: string;
  limit?: number;
}

export const SittingToday: React.FC<SittingTodayProps> = ({ doctors, heading, emptyText, limit = 24 }) => {
  const { lang, t, href } = useI18n();
  const { today, now } = useTodayDoctors(doctors);
  const sitting = (today ?? []).filter((d) => {
    const status = availabilityStatus(d);
    return status === "available" || status === "cancelled" || (d.live?.length ?? 0) > 0;
  });
  const shown = sitting.slice(0, limit);

  return (
    <section aria-labelledby="sitting-today" className="rounded-2xl border border-border bg-surface p-4 sm:p-5 flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="sitting-today" className="flex items-center gap-2 text-base font-bold text-ink">
          <CalendarCheck className="size-4.5 text-primary" aria-hidden="true" />
          {heading}
        </h2>
        {today && today[0] && <span className="text-xs font-semibold text-muted">{dayName(today[0].todayAvailability.day, lang)}</span>}
      </div>
      {!today ? (
        <div className="flex flex-col gap-2 motion-safe:animate-pulse" aria-busy="true">
          <span className="sr-only" role="status">
            {t.today.loadingSittings}
          </span>
          <div className="h-10 rounded-xl bg-canvas" />
          <div className="h-10 rounded-xl bg-canvas" />
        </div>
      ) : shown.length === 0 ? (
        <p className="text-sm text-muted">{emptyText}</p>
      ) : (
        <ul className="divide-y divide-border">
          {shown.map((d) => {
            const status = availabilityStatus(d);
            const live = d.live?.find((l) => !isStale(l, now));
            return (
              <li key={d.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                <div className="min-w-0">
                  <Link href={href(doctorPath(d))} className="text-sm font-bold text-ink hover:text-primary-dark hover:underline underline-offset-2">
                    {d.fullName}
                  </Link>
                  <p className="text-xs text-primary font-semibold">{specialtyLabel(d.specialty, lang)}</p>
                  {status === "available" && (
                    <p className="flex items-start gap-1 text-xs text-success-strong font-medium mt-0.5">
                      <Clock className="size-3.5 shrink-0 mt-px" aria-hidden="true" />
                      {d.todayAvailability.shifts.map((shift) => localizeShift(shift, lang)).join(" · ")}
                    </p>
                  )}
                  {status === "cancelled" && d.todayAvailability.note && (
                    <p className="text-xs text-danger-strong mt-0.5">{localizeShift(d.todayAvailability.note, lang)}</p>
                  )}
                </div>
                {live ? <LiveBadge live={live} className="self-start sm:self-center" /> : <AvailabilityBadge status={status} className="self-start sm:self-center" />}
              </li>
            );
          })}
        </ul>
      )}
      {sitting.length > shown.length && <p className="text-xs text-muted">{t.today.more(sitting.length - shown.length)}</p>}
    </section>
  );
};
