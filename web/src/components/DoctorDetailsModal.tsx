"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { X, ArrowUpRight, Building2, Clock, Phone, ShieldCheck, CalendarDays, Ticket, Smartphone, Languages, Navigation, Info, Radio } from "lucide-react";
import type { Doctor } from "@/types";
import { timeRange } from "@/lib/formatTime";
import { availabilityStatus, nextSittingDay, sortDays } from "@/lib/availability";
import { specialtyLabel } from "@/lib/specialty";
import { dayName, districtName, languageList, localizeShift, shiftName } from "@/i18n/format";
import { useI18n } from "@/i18n/client";
import { STATUS_TONE } from "@/components/AvailabilityBadge";
import { DoctorAvatar } from "@/components/DoctorAvatar";
import { Modal } from "@/components/Modal";
import { LiveBadge, LiveStatus } from "@/components/LiveStatus";
import { isStale, liveSummary } from "@/lib/live";
import { useNow } from "@/hooks/useNow";
import { trackEvent } from "@/lib/api";
import { button } from "@/lib/ui";
import { PANEL } from "@/lib/tone";
import { ShareButton } from "@/components/ShareButton";
import { doctorPath } from "@/lib/slug";

interface DoctorDetailsModalProps {
  doctor: Doctor | null;
  onClose: () => void;
  onOpenAppModal: () => void;
}

const mapsLink = (latitude: number, longitude: number) =>
  `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`;

const DoctorDetails: React.FC<{ doctor: Doctor; titleId: string; onClose: () => void; onOpenAppModal: () => void }> = ({
  doctor,
  titleId,
  onClose,
  onOpenAppModal,
}) => {
  const { lang, t, href } = useI18n();
  const m = t.doctorModal;
  const status = availabilityStatus(doctor);
  const today = doctor.todayAvailability;
  const nextDay = status === "available" ? null : nextSittingDay(doctor, lang);
  const establishments = doctor.affiliatedEstablishments ?? [];
  const schedulesByDay = sortDays((doctor.schedules ?? []).map((s) => s.dayOfWeek)).map((day) => ({
    day,
    items: doctor.schedules.filter((s) => s.dayOfWeek === day).sort((a, b) => a.startTime.localeCompare(b.startTime)),
  }));
  const now = useNow();
  const liveEntries = establishments.flatMap((est) => {
    const live = doctor.live?.find((l) => l.establishmentId === est.id);
    return live ? [{ est, live, stale: isStale(live, now) }] : [];
  });
  const currentLive = new Map(liveEntries.filter((e) => !e.stale).map((e) => [e.est.id, e.live]));
  const liveNow = currentLive.size > 0;
  const liveText = liveEntries.map(({ est, live, stale }) => `${est.name}: ${liveSummary(live, stale, lang)}`).join(". ");
  const [initialLiveText] = useState(liveText);
  const announcement = liveText === initialLiveText ? "" : liveText || t.live.cleared;
  const viewEstablishmentId = doctor.primaryEstablishment?.id ?? establishments[0]?.id;
  const viewTracked = useRef(false);

  useEffect(() => {
    if (viewTracked.current || !viewEstablishmentId) return;
    viewTracked.current = true;
    trackEvent("view", viewEstablishmentId, doctor.id);
  }, [doctor.id, viewEstablishmentId]);

  return (
    <>
      <div className="flex items-center justify-between gap-2 pl-5 pr-3 py-2.5 border-b border-border">
        <span className="font-bold text-ink text-base truncate">{m.profile}</span>
        <div className="flex items-center gap-1 shrink-0">
          <Link href={href(doctorPath(doctor))} className={button("ghost", "sm")}>
            <ArrowUpRight className="size-4" aria-hidden="true" />
            <span className="hidden min-[400px]:inline">{m.openFullPage}</span>
            <span className="min-[400px]:hidden">{m.fullPage}</span>
          </Link>
          <ShareButton doctor={doctor} placement="down" />
          <button type="button" onClick={onClose} className={button("subtle", "icon")} aria-label={t.common.close}>
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="overflow-y-auto overscroll-contain flex-1 p-4 sm:p-5 flex flex-col gap-6">
        <div className="flex items-start gap-3 sm:gap-4">
          <DoctorAvatar
            name={doctor.fullName}
            photoUrl={doctor.photoUrl}
            sizes="80px"
            className="size-16 sm:size-20 rounded-2xl"
            textClassName="text-2xl"
          />
          <div className="flex flex-col min-w-0">
            <h2 id={titleId} className="text-lg sm:text-xl font-bold text-ink leading-tight text-balance">
              {doctor.fullName}
            </h2>
            <span className="text-sm font-semibold text-primary mt-0.5">{specialtyLabel(doctor.specialty, lang)}</span>
            {doctor.qualifications && <p className="text-xs text-muted mt-1">{doctor.qualifications}</p>}
            {doctor.registrationNumber && (
              <div className="flex items-center gap-1.5 text-xs text-primary-dark font-medium mt-1.5">
                <ShieldCheck className="w-4 h-4 text-primary shrink-0" />
                <span>{t.common.registration(doctor.registrationNumber, doctor.council)}</span>
              </div>
            )}
            {doctor.languages?.length > 0 && (
              <div className="flex items-center gap-1.5 text-xs text-muted mt-1">
                <Languages className="w-3.5 h-3.5 shrink-0" />
                <span>{t.common.speaks(languageList(doctor.languages, lang))}</span>
              </div>
            )}
          </div>
        </div>

        <p className="sr-only" aria-live="polite" aria-atomic="true">
          {announcement}
        </p>

        {liveEntries.length > 0 && (
          <section className="flex flex-col gap-2.5" aria-labelledby={`${titleId}-live`}>
            <h3 id={`${titleId}-live`} className="flex items-center gap-2 text-sm font-bold text-ink">
              <Radio className="w-4 h-4 text-primary" aria-hidden="true" />
              {t.live.fromChamber}
            </h3>
            {liveEntries.map(({ est, live }) => (
              <LiveStatus key={est.id} live={live} place={est.name} />
            ))}
          </section>
        )}

        <div className={`${PANEL} flex flex-col gap-1.5 text-ink ${STATUS_TONE[status].panel}`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
              <span className={`size-2 rounded-full ${STATUS_TONE[status].dot}`} aria-hidden="true" />
              {liveNow ? m.scheduleStatus(t.status[status]) : t.status[status]}
            </span>
            {today?.day && <span className="text-xs font-semibold text-muted">{dayName(today.day, lang)}</span>}
          </div>
          {status === "available" && today.shifts.length > 0 && (
            <div className="flex items-start gap-1.5 text-xs text-ink">
              <Clock className="w-3.5 h-3.5 text-success-strong shrink-0 mt-px" />
              <span>
                <span className="font-semibold">{t.doctorCard.today}</span>
                {today.shifts.map((shift) => localizeShift(shift, lang)).join(" · ")}
              </span>
            </div>
          )}
          {status === "cancelled" && (
            <p className="text-xs text-danger-strong font-medium">
              {today?.note ? localizeShift(today.note, lang) : m.cancelled}
            </p>
          )}
          {status === "no_schedule" && (
            <p className="text-xs text-muted">{m.notListed}</p>
          )}
          {status !== "cancelled" && today?.note && (
            <p className="text-xs text-warning-strong font-medium">{localizeShift(today.note, lang)}</p>
          )}
          {nextDay && (
            <p className="text-xs text-muted">
              {t.doctorCard.nextSitting}
              <span className="font-semibold text-ink">{nextDay}</span>
            </p>
          )}
        </div>

        <section className="flex flex-col gap-3" aria-labelledby={`${titleId}-weekly`}>
          <h3 id={`${titleId}-weekly`} className="flex items-center gap-2 text-sm font-bold text-ink">
            <CalendarDays className="w-4 h-4 text-primary" />
            {m.weekly}
          </h3>
          {schedulesByDay.length === 0 ? (
            <p className={`${PANEL} bg-canvas border-border border-dashed text-muted text-xs text-center`}>
              {m.noRegular}
            </p>
          ) : (
            <div className="flex flex-col gap-2.5">
              {schedulesByDay.map(({ day, items }) => (
                <div
                  key={day}
                  className={`${PANEL} flex flex-col gap-2 ${day === today?.day ? "border-primary/40 bg-primary-tint" : "border-border bg-canvas/60"}`}
                >
                  <span
                    className={`self-start inline-flex items-center px-2 py-0.5 rounded-full border text-[11px] font-bold uppercase tracking-wider ${
                      day === today?.day ? "bg-primary border-primary text-white" : "bg-surface border-border text-primary-dark"
                    }`}
                  >
                    {dayName(day, lang)}
                    {day === today?.day ? m.todaySuffix : ""}
                  </span>
                  {items.map((sch) => {
                    const est = establishments.find((e) => e.id === sch.establishmentId);
                    const place = [est?.name, sch.roomNumber].filter(Boolean).join(" · ");
                    return (
                      <div key={sch.id} className="flex flex-col gap-1 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-1 font-bold text-ink">
                            <Clock className="w-3.5 h-3.5 text-primary" />
                            {timeRange(sch.startTime, sch.endTime, lang)}
                          </span>
                          {sch.shiftName && <span className="text-muted font-medium">{shiftName(sch.shiftName, lang)}</span>}
                        </div>
                        {(place || sch.tokenPolicy) && (
                          <div className="flex items-center justify-between gap-2 text-muted">
                            <span className="truncate">{place}</span>
                            {sch.tokenPolicy && (
                              <span className="flex items-center gap-1 text-[11px] font-semibold text-ink shrink-0">
                                <Ticket className="w-3 h-3 text-primary" />
                                {sch.tokenPolicy}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          )}
        </section>

        {establishments.length > 0 && (
          <section className="flex flex-col gap-3" aria-labelledby={`${titleId}-chambers`}>
            <h3 id={`${titleId}-chambers`} className="flex items-center gap-2 text-sm font-bold text-ink">
              <Building2 className="w-4 h-4 text-primary" />
              {m.chambers}
            </h3>
            <div className="flex flex-col gap-2.5">
              {establishments.map((est) => (
                <div key={est.id} className={`${PANEL} border-border bg-surface flex items-start justify-between gap-3`}>
                  <div className="min-w-0">
                    <h4 className="text-sm font-bold text-ink text-pretty">{est.name}</h4>
                    {currentLive.has(est.id) && <LiveBadge live={currentLive.get(est.id)!} className="mt-1" />}
                    {est.address && <p className="text-xs text-muted mt-0.5">{est.address}</p>}
                    <span className="text-[11px] text-primary-dark font-medium">
                      {[est.subDistrict, districtName(est.district, lang)].filter(Boolean).join(", ")}
                      {est.pinCode ? ` · ${t.common.pin(est.pinCode)}` : ""}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {Number.isFinite(est.latitude) && Number.isFinite(est.longitude) && (
                      <a
                        href={mapsLink(est.latitude, est.longitude)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => trackEvent("directions", est.id, doctor.id)}
                        className={button("secondary", "icon")}
                        aria-label={t.common.directionsAria(est.name)}
                      >
                        <Navigation className="size-4" aria-hidden="true" />
                      </a>
                    )}
                    {est.phone && (
                      <a
                        href={`tel:${est.phone}`}
                        onClick={() => trackEvent("call", est.id, doctor.id)}
                        className={button("primary", "icon")}
                        aria-label={t.common.callAria(est.name)}
                      >
                        <Phone className="size-4" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <p className="flex items-start gap-2 text-[11px] text-muted leading-relaxed">
          <Info className="w-3.5 h-3.5 shrink-0 mt-px" />
          {m.note}
        </p>

        <div className={`${PANEL} bg-primary-tint border-primary-soft flex items-center justify-between gap-3`}>
          <div className="flex items-center gap-2.5 min-w-0">
            <Smartphone className="w-5 h-5 text-primary shrink-0" />
            <div className="flex flex-col">
              <span className="text-xs font-bold text-primary-dark">{m.appTitle}</span>
              <span className="text-[11px] text-muted">{m.appBody}</span>
            </div>
          </div>
          <button type="button" onClick={onOpenAppModal} className={button("primary", "sm", "shrink-0")}>
            {t.nav.getApp}
          </button>
        </div>
      </div>
    </>
  );
};

export const DoctorDetailsModal: React.FC<DoctorDetailsModalProps> = ({ doctor, onClose, onOpenAppModal }) => {
  const titleId = useId();
  return (
    <Modal open={doctor !== null} onClose={onClose} labelledBy={titleId} className="max-w-xl">
      {doctor && <DoctorDetails key={doctor.id} doctor={doctor} titleId={titleId} onClose={onClose} onOpenAppModal={onOpenAppModal} />}
    </Modal>
  );
};
