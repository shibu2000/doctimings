"use client";

import React, { useId, useState } from "react";
import { X, Navigation, Search, Check, AlertCircle } from "lucide-react";
import type { SearchLocation, Town } from "@/types";
import { detectPosition, locationFromCoords, locationFromTown } from "@/lib/location";
import { Modal } from "@/components/Modal";
import { button, FIELD } from "@/lib/ui";
import { districtName, townName } from "@/i18n/format";
import { useI18n } from "@/i18n/client";

interface LocationModalProps {
  isOpen: boolean;
  towns: Town[];
  current: SearchLocation | null;
  onClose: () => void;
  onSelect: (location: SearchLocation) => void;
}

const LocationPicker: React.FC<Omit<LocationModalProps, "isOpen"> & { titleId: string }> = ({
  towns,
  current,
  onClose,
  onSelect,
  titleId,
}) => {
  const { lang, t } = useI18n();
  const l = t.location;
  const [searchTerm, setSearchTerm] = useState("");
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  const choose = (location: SearchLocation) => {
    onSelect(location);
    onClose();
  };

  const handleUseCurrentLocation = async () => {
    setIsLocating(true);
    setLocationError(null);
    const result = await detectPosition(15000);
    setIsLocating(false);
    if (result.ok) choose(locationFromCoords(towns, result.latitude, result.longitude));
    else setLocationError(l.errors[result.reason]);
  };

  const q = searchTerm.toLowerCase().trim();
  const filtered = towns.filter(
    (town) =>
      !q ||
      town.name.toLowerCase().includes(q) ||
      town.district.toLowerCase().includes(q) ||
      Boolean(town.nameBn?.includes(searchTerm.trim())) ||
      districtName(town.district, "bn").includes(searchTerm.trim())
  );
  const districts = [...new Set(filtered.map((t) => t.district))];

  return (
    <>
      <div className="flex items-center justify-between gap-3 pl-5 pr-3 py-3 border-b border-border">
        <div className="min-w-0">
          <h2 id={titleId} className="text-lg font-bold text-ink">
            {l.title}
          </h2>
          <p className="text-xs text-muted">{l.subtitle}</p>
        </div>
        <button type="button" onClick={onClose} className={button("subtle", "icon")} aria-label={t.common.close}>
          <X className="size-5" aria-hidden="true" />
        </button>
      </div>

      <div className="p-4 border-b border-border bg-canvas/60 flex flex-col gap-3">
        <button
          type="button"
          onClick={handleUseCurrentLocation}
          disabled={isLocating}
          className={button("primary", "md", "w-full")}
        >
          <Navigation className={`size-4 text-primary-soft ${isLocating ? "motion-safe:animate-pulse" : ""}`} aria-hidden="true" />
          {isLocating ? l.finding : l.useCurrent}
        </button>

        {locationError && (
          <div role="alert" className="p-3 rounded-xl bg-warning-soft border border-warning/30 text-warning-strong text-xs flex items-start gap-2">
            <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
            <span>{locationError}</span>
          </div>
        )}

        <div className="relative">
          <Search className="size-4 text-subtle absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
          <input
            type="search"
            placeholder={l.searchPlaceholder}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className={`${FIELD} h-11 pl-10 pr-4`}
            aria-label={l.searchAria}
          />
        </div>
      </div>

      <div className="overflow-y-auto overscroll-contain flex-1 p-4 flex flex-col gap-4">
        {towns.length === 0 ? (
          <p className="text-center py-8 text-muted text-sm">{l.townsFailed}</p>
        ) : filtered.length === 0 ? (
          <p className="text-center py-8 text-muted text-sm">{l.noMatch(searchTerm)}</p>
        ) : (
          districts.map((district) => (
            <div key={district} className="flex flex-col gap-1">
              <h3 className="text-xs font-bold uppercase tracking-wider text-primary-dark bg-primary-tint px-3 py-1.5 rounded-lg">{districtName(district, lang)}</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 mt-1">
                {filtered
                  .filter((town) => town.district === district)
                  .map((town) => {
                    const selected = current?.townId === town.id && current.source === "town";
                    return (
                      <button
                        type="button"
                        key={town.id}
                        onClick={() => choose(locationFromTown(town))}
                        aria-pressed={selected}
                        className={`flex items-center justify-between gap-2 min-h-11 px-3 py-2 rounded-xl text-left text-sm transition-colors cursor-pointer ${
                          selected ? "bg-primary-soft/70 text-primary-dark font-bold" : "hover:bg-canvas text-ink"
                        }`}
                      >
                        <span>
                          {townName(town, lang)}
                          <span className="block text-xs font-normal text-muted">{t.common.doctors(town.doctorCount)}</span>
                        </span>
                        {selected && <Check className="size-4 text-primary shrink-0" aria-hidden="true" />}
                      </button>
                    );
                  })}
              </div>
            </div>
          ))
        )}
      </div>
    </>
  );
};

export const LocationModal: React.FC<LocationModalProps> = ({ isOpen, ...props }) => {
  const titleId = useId();
  return (
    <Modal open={isOpen} onClose={props.onClose} labelledBy={titleId} className="max-w-lg">
      <LocationPicker {...props} titleId={titleId} />
    </Modal>
  );
};
