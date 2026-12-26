"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { Search, MapPin, SlidersHorizontal, RotateCcw, CalendarDays, CheckCircle2, AlertCircle, Users, Loader2, X, DoorOpen, WifiOff } from "lucide-react";
import type { Doctor, LiveResponse, SearchApiResponse, Town } from "@/types";
import { fetchDoctor, fetchDoctors } from "@/lib/api";
import { withTodayAvailability } from "@/lib/availability";
import { button } from "@/lib/ui";
import { distanceKm, locationFromTown, locationLabel } from "@/lib/location";
import { ApiError } from "@/lib/api";
import { districtName, townName } from "@/i18n/format";
import { useI18n } from "@/i18n/client";
import type { Dictionary } from "@/i18n";
import { hasLive, isInChamber, mergeLive, primaryLive } from "@/lib/live";
import { useSearchLocation } from "@/hooks/useSearchLocation";
import { useLivePolling } from "@/hooks/useLivePolling";
import { useNow } from "@/hooks/useNow";
import { useSpecialties } from "@/hooks/useSpecialties";
import { Header } from "@/components/Header";
import { LocationModal } from "@/components/LocationModal";
import { ALL_SPECIALTIES, SpecialtyFilter } from "@/components/SpecialtyFilter";
import { DoctorCard, DoctorCardSkeleton } from "@/components/DoctorCard";
import { EmptyState } from "@/components/EmptyState";
import { MissingClinicButton } from "@/components/directory/MissingClinic";
import { DoctorDetailsModal } from "@/components/DoctorDetailsModal";
import { SmartAppBanner } from "@/components/SmartAppBanner";
import { AppDownloadModal } from "@/components/AppDownloadModal";
import { ForClinics } from "@/components/ForClinics";
import { Footer, type FooterTown } from "@/components/Footer";

const RADIUS_OPTIONS = [15, 25, 50, 100];
const DEFAULT_RADIUS_KM = 25;
const PAGE_SIZE = 24;

interface ResultMeta {
  page: number;
  totalPages: number;
  total: number;
  radiusKm: number;
  expanded: boolean;
}

const toMeta = (response: SearchApiResponse, requestedRadius: number): ResultMeta => ({
  page: response.pagination?.page ?? 1,
  totalPages: response.pagination?.totalPages ?? 1,
  total: response.pagination?.total ?? response.data.length,
  radiusKm: response.searchMeta?.appliedRadiusKm ?? requestedRadius,
  expanded: Boolean(response.searchMeta?.autoExpandedRadius),
});

const errorMessage = (err: unknown, t: Dictionary) => (err instanceof ApiError && err.status >= 500 ? t.home.serverError : t.home.loadError);

const DOCTOR_PARAM = "doctor";

const clearDoctorParam = () => {
  const url = new URL(window.location.href);
  if (!url.searchParams.has(DOCTOR_PARAM)) return;
  url.searchParams.delete(DOCTOR_PARAM);
  window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
};

const toggleChip = (active: boolean, idle: string) =>
  `inline-flex items-center gap-1.5 min-h-11 sm:min-h-9 px-3.5 rounded-full border text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
    active ? "bg-success-strong border-success-strong text-white shadow-xs" : idle
  }`;

interface HomeClientProps {
  directory?: React.ReactNode;
  footerTowns?: FooterTown[];
}

export function HomeClient({ directory, footerTowns }: HomeClientProps) {
  const { lang, t } = useI18n();
  const h = t.home;
  const { towns, location, locating, locationDenied, setLocation } = useSearchLocation();
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [isAppModalOpen, setIsAppModalOpen] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSpecialty, setSelectedSpecialty] = useState(ALL_SPECIALTIES);
  const [availableOnly, setAvailableOnly] = useState(false);
  const [inChamberOnly, setInChamberOnly] = useState(false);
  const [radiusKm, setRadiusKm] = useState(DEFAULT_RADIUS_KM);

  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [meta, setMeta] = useState<ResultMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const controller = useRef<AbortController | null>(null);

  const latitude = location?.latitude;
  const longitude = location?.longitude;
  const query = searchQuery.trim();
  const placeName = location ? locationLabel(location, towns, lang) : h.yourArea;

  const fetchPage = useCallback(
    (page: number, signal: AbortSignal) =>
      fetchDoctors(
        {
          q: query || undefined,
          latitude,
          longitude,
          radiusKm,
          specialty: selectedSpecialty !== ALL_SPECIALTIES ? selectedSpecialty : undefined,
          availableOnly,
          page,
          limit: PAGE_SIZE,
        },
        signal
      ),
    [query, latitude, longitude, radiusKm, selectedSpecialty, availableOnly]
  );

  const loadFirstPage = useCallback(async () => {
    controller.current?.abort();
    const current = new AbortController();
    controller.current = current;
    setLoading(true);
    setLoadingMore(false);
    setError(null);
    setLoadMoreError(null);
    try {
      const response = await fetchPage(1, current.signal);
      if (current.signal.aborted) return;
      setDoctors(response.data ?? []);
      setMeta(toMeta(response, radiusKm));
    } catch (err) {
      if (current.signal.aborted) return;
      setError(errorMessage(err, t));
    } finally {
      if (!current.signal.aborted) setLoading(false);
    }
  }, [fetchPage, radiusKm, t]);

  const loadMore = async () => {
    const current = controller.current;
    if (!meta || !current || loadingMore) return;
    setLoadingMore(true);
    setLoadMoreError(null);
    try {
      const response = await fetchPage(meta.page + 1, current.signal);
      if (current.signal.aborted) return;
      setDoctors((prev) => {
        const seen = new Set(prev.map((d) => d.id));
        return [...prev, ...(response.data ?? []).filter((d) => !seen.has(d.id))];
      });
      setMeta(toMeta(response, radiusKm));
    } catch (err) {
      if (current.signal.aborted) return;
      setLoadMoreError(errorMessage(err, t));
    } finally {
      if (!current.signal.aborted) setLoadingMore(false);
    }
  };

  useEffect(() => {
    if (locating) return;
    const timer = setTimeout(loadFirstPage, 250);
    return () => clearTimeout(timer);
  }, [loadFirstPage, locating]);

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get(DOCTOR_PARAM);
    if (!id) return;
    const request = new AbortController();
    fetchDoctor(id, request.signal)
      .then((doctor) => setSelectedDoctor((current) => current ?? withTodayAvailability(doctor)))
      .catch(() => {
        if (!request.signal.aborted) clearDoctorParam();
      });
    return () => request.abort();
  }, []);

  const applyLive = (feed: LiveResponse) => {
    setDoctors((prev) => mergeLive(prev, feed));
    setSelectedDoctor((prev) => (prev ? mergeLive([prev], feed)[0] : prev));
  };

  useLivePolling(applyLive, !locating);
  const now = useNow();
  const specialties = useSpecialties(doctors);

  const closeDoctor = () => {
    setSelectedDoctor(null);
    clearDoctorParam();
  };

  const handleSelectTown = (town: Town) => setLocation(locationFromTown(town));

  const nearbyTowns = location
    ? towns
        .filter((t) => t.doctorCount > 0 && t.id !== location.townId)
        .map((t) => ({ town: t, km: distanceKm(location.latitude, location.longitude, t.latitude, t.longitude) }))
        .sort((a, b) => a.km - b.km)
        .slice(0, 3)
    : [];

  const filtersActive =
    Boolean(query) || selectedSpecialty !== ALL_SPECIALTIES || availableOnly || inChamberOnly || radiusKm !== DEFAULT_RADIUS_KM;
  const handleResetFilters = () => {
    setSearchQuery("");
    setSelectedSpecialty(ALL_SPECIALTIES);
    setAvailableOnly(false);
    setInChamberOnly(false);
    setRadiusKm(DEFAULT_RADIUS_KM);
  };

  const showLiveChip = inChamberOnly || hasLive(doctors);
  const visibleDoctors = inChamberOnly ? doctors.filter((d) => isInChamber(primaryLive(d), now)) : doctors;
  const openDoctor = selectedDoctor && (doctors.find((d) => d.id === selectedDoctor.id) ?? selectedDoctor);

  const showSkeleton = locating || (loading && doctors.length === 0);
  const hasMore = Boolean(meta && doctors.length < meta.total && meta.page < meta.totalPages);
  const nextRadius = RADIUS_OPTIONS.find((r) => r > (meta?.radiusKm ?? radiusKm));

  const locationLine = locating
    ? h.detecting
    : locationDenied && location?.source !== "gps"
      ? h.locationOff(placeName)
      : h.searchingAround(placeName);

  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      <Header
        location={location}
        locationName={location ? placeName : undefined}
        locating={locating}
        onOpenLocationModal={() => setIsLocationModalOpen(true)}
        onOpenAppModal={() => setIsAppModalOpen(true)}
      />

      <main className="flex-1 flex flex-col pb-12">
        <section className="bg-primary-dark text-white pt-8 pb-10 sm:pt-12 sm:pb-14 px-4 sm:px-6">
          <div className="max-w-4xl mx-auto flex flex-col items-center text-center gap-4">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-primary-soft text-xs font-semibold">
              <span className="size-2 rounded-full bg-primary-soft motion-safe:animate-pulse" aria-hidden="true" />
              {h.badge}
            </span>

            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight max-w-2xl leading-tight text-balance">{h.title}</h1>

            <p className="text-sm text-white/75 max-w-lg leading-relaxed text-pretty">
              {locating ? (
                h.finding
              ) : (
                <>
                  {h.sittingAround.before}
                  <span className="font-semibold text-white">
                    {placeName}
                    {location?.district ? ` (${districtName(location.district, lang)})` : ""}
                  </span>
                  {h.sittingAround.after}
                </>
              )}
            </p>

            <form className="w-full max-w-2xl mt-2 flex flex-col gap-1" role="search" onSubmit={(e) => e.preventDefault()}>
              <div className="relative">
                <Search className="size-5 text-subtle absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                <input
                  type="search"
                  enterKeyHint="search"
                  placeholder={h.searchPlaceholder}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label={h.searchPlaceholder}
                  className="w-full h-13 pl-12 pr-13 bg-surface text-ink rounded-2xl shadow-lg border border-white/20 text-base sm:text-sm font-medium placeholder:text-subtle focus:outline-none focus:ring-4 focus:ring-primary-soft/40 [&::-webkit-search-cancel-button]:appearance-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className={button("subtle", "icon", "absolute right-1 top-1/2 -translate-y-1/2")}
                    aria-label={h.clearSearch}
                  >
                    <X className="size-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="flex items-center justify-between gap-3 text-xs text-white/75 pl-1">
                <span className="flex items-center gap-1.5 min-w-0">
                  <MapPin className="size-3.5 text-primary-soft shrink-0" aria-hidden="true" />
                  <span className="truncate">{locationLine}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setIsLocationModalOpen(true)}
                  className="inline-flex items-center min-h-11 px-2 -mr-2 rounded-xl text-primary-soft hover:text-white underline underline-offset-2 font-semibold cursor-pointer shrink-0 focus-visible:outline-white"
                >
                  {h.changeTown}
                </button>
              </div>
            </form>
          </div>
        </section>

        <div className="max-w-6xl mx-auto w-full px-4 sm:px-6 pt-6 flex flex-col gap-6">
          <div className="bg-surface rounded-2xl p-4 border border-border shadow-xs flex flex-col gap-3 overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="size-4 text-primary" aria-hidden="true" />
                <span className="text-xs font-bold uppercase tracking-wider text-ink">{h.filters}</span>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setAvailableOnly(!availableOnly)}
                  aria-pressed={availableOnly}
                  className={toggleChip(availableOnly, "bg-surface border-border text-ink hover:bg-canvas hover:border-subtle")}
                >
                  <CalendarDays className="size-3.5" aria-hidden="true" />
                  {h.availableToday}
                  {availableOnly && <CheckCircle2 className="size-3.5" aria-hidden="true" />}
                </button>

                {showLiveChip && (
                  <button
                    type="button"
                    onClick={() => setInChamberOnly(!inChamberOnly)}
                    aria-pressed={inChamberOnly}
                    className={toggleChip(inChamberOnly, "bg-success-soft/60 border-success/30 text-success-strong hover:bg-success-soft")}
                  >
                    <DoorOpen className="size-3.5" aria-hidden="true" />
                    {h.inChamberNow}
                    {inChamberOnly && <CheckCircle2 className="size-3.5" aria-hidden="true" />}
                  </button>
                )}

                <label className="inline-flex items-center gap-2 text-xs text-muted font-medium">
                  <span className="sr-only sm:not-sr-only">{h.radius}</span>
                  <select
                    value={radiusKm}
                    onChange={(e) => setRadiusKm(Number(e.target.value))}
                    aria-label={h.radiusAria}
                    className="min-h-11 sm:min-h-9 bg-surface border border-border rounded-full pl-3.5 pr-8 text-xs font-semibold text-ink cursor-pointer hover:border-subtle focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/15"
                  >
                    {RADIUS_OPTIONS.map((r) => (
                      <option key={r} value={r}>
                        {h.within(r)}
                      </option>
                    ))}
                  </select>
                </label>

                {filtersActive && (
                  <button type="button" onClick={handleResetFilters} className={button("subtle", "sm")}>
                    <RotateCcw className="size-3.5" aria-hidden="true" />
                    {h.reset}
                  </button>
                )}
              </div>
            </div>

            <SpecialtyFilter specialties={specialties} selectedSpecialty={selectedSpecialty} onSelectSpecialty={setSelectedSpecialty} />
          </div>

          <div className="flex flex-wrap items-end justify-between gap-2">
            <div className="flex flex-col gap-0.5 min-w-0">
              <h2 className="text-lg font-bold text-ink tracking-tight">{h.doctorsNear(placeName)}</h2>
              <p className="text-xs text-muted font-medium min-h-4" aria-live="polite">
                {!showSkeleton && !error && meta && meta.total > 0 &&
                  (inChamberOnly
                    ? h.inChamberSummary(visibleDoctors.length, doctors.length, meta.total)
                    : h.showingSummary(doctors.length, meta.total, meta.radiusKm))}
              </p>
            </div>
            {meta?.expanded && !showSkeleton && (
              <span className="text-xs text-warning-strong font-semibold bg-warning-soft px-2.5 py-1 rounded-full border border-warning/30">
                {h.expanded(radiusKm, meta.radiusKm)}
              </span>
            )}
          </div>

          {error && doctors.length > 0 && (
            <div role="alert" className="p-3 pl-4 rounded-xl bg-danger-soft border border-danger/30 text-danger-strong text-xs flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 min-w-0">
                <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </span>
              <button type="button" onClick={loadFirstPage} className={button("secondary", "sm", "shrink-0")}>
                {t.common.retry}
              </button>
            </div>
          )}

          {showSkeleton ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4" aria-busy="true">
              <span className="sr-only" role="status">
                {h.loadingDoctors}
              </span>
              {Array.from({ length: 6 }, (_, i) => (
                <DoctorCardSkeleton key={i} />
              ))}
            </div>
          ) : error && doctors.length === 0 ? (
            <EmptyState
              icon={WifiOff}
              tone="danger"
              role="alert"
              title={h.loadErrorTitle}
              actions={
                <button type="button" onClick={loadFirstPage} className={button("primary")}>
                  {t.common.tryAgain}
                </button>
              }
            >
              <p>{error}</p>
            </EmptyState>
          ) : doctors.length === 0 ? (
            <EmptyState
              icon={Users}
              title={h.noDoctorsNear(placeName)}
              actions={
                <>
                  {nextRadius && (
                    <button type="button" onClick={() => setRadiusKm(nextRadius)} className={button("primary")}>
                      {h.searchWithin(nextRadius)}
                    </button>
                  )}
                  {filtersActive && (
                    <button type="button" onClick={handleResetFilters} className={button("secondary")}>
                      {h.clearFilters}
                    </button>
                  )}
                  <button type="button" onClick={() => setIsLocationModalOpen(true)} className={button("secondary")}>
                    {h.changeLocation}
                  </button>
                  <MissingClinicButton />
                </>
              }
            >
              <p>
                {nearbyTowns.length ? h.tryNearby : h.tryWider}
              </p>
              {nearbyTowns.length > 0 && (
                <div className="flex flex-wrap justify-center gap-2">
                  {nearbyTowns.map(({ town, km }) => (
                    <button
                      type="button"
                      key={town.id}
                      onClick={() => handleSelectTown(town)}
                      className={button("soft", "sm")}
                    >
                      {h.nearbyTown(townName(town, lang), town.doctorCount, Math.round(km))}
                    </button>
                  ))}
                </div>
              )}
            </EmptyState>
          ) : (
            <>
              {visibleDoctors.length === 0 ? (
                <EmptyState
                  icon={DoorOpen}
                  tone="success"
                  title={h.noneInChamberTitle}
                  actions={
                    <button type="button" onClick={() => setInChamberOnly(false)} className={button("primary")}>
                      {h.showAll}
                    </button>
                  }
                >
                  <p>{h.noneInChamberBody(hasMore)}</p>
                </EmptyState>
              ) : (
                <div
                  className={`grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 transition-opacity ${loading ? "opacity-60" : ""}`}
                  aria-busy={loading}
                >
                  {visibleDoctors.map((doctor) => (
                    <DoctorCard key={doctor.id} doctor={doctor} onSelect={setSelectedDoctor} />
                  ))}
                </div>
              )}

              {(hasMore || loadMoreError) && !loading && (
                <div className="flex flex-col items-center gap-2">
                  {loadMoreError && (
                    <p role="alert" className="text-xs text-danger-strong">
                      {loadMoreError}
                    </p>
                  )}
                  <button type="button" onClick={loadMore} disabled={loadingMore} className={button("secondary")}>
                    {loadingMore && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
                    {loadingMore ? t.common.loading : loadMoreError ? t.common.tryAgain : h.showMore(meta ? meta.total - doctors.length : 0)}
                  </button>
                </div>
              )}
            </>
          )}

          {directory}

          <ForClinics lang={lang} />
        </div>
      </main>

      <Footer lang={lang} towns={footerTowns?.length ? footerTowns : towns} />

      <SmartAppBanner onOpenAppModal={() => setIsAppModalOpen(true)} />

      <LocationModal
        isOpen={isLocationModalOpen}
        towns={towns}
        current={location}
        onClose={() => setIsLocationModalOpen(false)}
        onSelect={setLocation}
      />

      <DoctorDetailsModal
        doctor={openDoctor}
        onClose={closeDoctor}
        onOpenAppModal={() => {
          closeDoctor();
          setIsAppModalOpen(true);
        }}
      />

      <AppDownloadModal isOpen={isAppModalOpen} onClose={() => setIsAppModalOpen(false)} />
    </div>
  );
}
