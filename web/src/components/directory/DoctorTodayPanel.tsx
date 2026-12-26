"use client";

import React from "react";
import { Clock, Radio } from "lucide-react";
import type { Doctor } from "@/types";
import { availabilityStatus, nextSittingDay } from "@/lib/availability";
import { dayName, localizeShift } from "@/i18n/format";
import { useI18n } from "@/i18n/client";
import { STATUS_TONE } from "@/components/AvailabilityBadge";
import { LiveStatus } from "@/components/LiveStatus";
import { useTodayDoctors } from "@/hooks/useTodayDoctors";
import { PANEL } from "@/lib/tone";

export const DoctorTodayPanel: React.FC<{ doctor: Doctor }> = ({ doctor }) => {
  const { lang, t } = useI18n();
  const { today } = useTodayDoctors([doctor]);
  const current = today?.[0];

  if (!current) {
    return (
      <div className={`${PANEL} border-border bg-surface motion-safe:animate-pulse`} aria-busy="true">
        <span className="sr-only" role="status">
          {t.today.loading}
        </span>
        <div className="h-3 w-32 rounded bg-border" />
        <div className="h-3 w-48 rounded bg-canvas mt-2.5" />
      </div>
    );
  }

  const status = availabilityStatus(current);
  const info = current.todayAvailability;
  const nextDay = status === "available" ? null : nextSittingDay(current, lang);
  const establishments = current.affiliatedEstablishments ?? [];
  const liveEntries = establishments.flatMap((est) => {
    const live = current.live?.find((l) => l.establishmentId === est.id);
    return live ? [{ est, live }] : [];
  });

  return (
    <section aria-labelledby="today-heading" className="flex flex-col gap-2.5">
      <div className={`${PANEL} flex flex-col gap-1.5 text-ink ${STATUS_TONE[status].panel}`}>
        <div className="flex items-center justify-between gap-2">
          <h2 id="today-heading" className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
            <span className={`size-2 rounded-full ${STATUS_TONE[status].dot}`} aria-hidden="true" />
            {t.today.heading(t.status[status])}
          </h2>
          <span className="text-xs font-semibold text-muted">{dayName(info.day, lang)}</span>
        </div>
        {status === "available" && info.shifts.length > 0 && (
          <p className="flex items-start gap-1.5 text-sm">
            <Clock className="size-4 text-success-strong shrink-0 mt-0.5" aria-hidden="true" />
            <span>{info.shifts.map((shift) => localizeShift(shift, lang)).join(" · ")}</span>
          </p>
        )}
        {status === "cancelled" && (
          <p className="text-sm text-danger-strong font-medium">{info.note ? localizeShift(info.note, lang) : t.today.cancelled}</p>
        )}
        {status === "no_schedule" && <p className="text-sm text-muted">{t.today.notListed}</p>}
        {status !== "cancelled" && info.note && <p className="text-sm text-warning-strong font-medium">{localizeShift(info.note, lang)}</p>}
        {nextDay && (
          <p className="text-xs text-muted">
            {t.today.nextSitting}
            <span className="font-semibold text-ink">{nextDay}</span>
          </p>
        )}
      </div>
      {liveEntries.length > 0 && (
        <div className="flex flex-col gap-2">
          <h3 className="flex items-center gap-2 text-sm font-bold text-ink">
            <Radio className="size-4 text-primary" aria-hidden="true" />
            {t.live.fromChamber}
          </h3>
          {liveEntries.map(({ est, live }) => (
            <LiveStatus key={est.id} live={live} place={est.name} />
          ))}
        </div>
      )}
    </section>
  );
};
