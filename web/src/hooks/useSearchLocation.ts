"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { SearchLocation, Town } from "@/types";
import { fetchTowns, type TownsResponse } from "@/lib/api";
import { detectPosition, locationFromCoords, readSavedLocation, saveLocation, type DetectResult } from "@/lib/location";

const LOCATE_DEADLINE_MS = 8000;
const LATE_GPS_TIMEOUT_MS = 60000;
const NO_TOWNS: TownsResponse = { data: [], defaultLocation: null };

const MEDINIPUR: SearchLocation = {
  name: "Medinipur",
  district: "Paschim Medinipur",
  latitude: 22.4257,
  longitude: 87.3199,
  townId: "medinipur-sadar",
  source: "town",
};

const after = <T>(ms: number, value: T) => new Promise<T>((resolve) => setTimeout(() => resolve(value), ms));

const fallbackLocation = ({ defaultLocation }: TownsResponse): SearchLocation =>
  readSavedLocation() ??
  (defaultLocation ? { ...defaultLocation, townId: defaultLocation.id, source: "town" } : MEDINIPUR);

export const useSearchLocation = () => {
  const [towns, setTowns] = useState<Town[]>([]);
  const [location, setLocationState] = useState<SearchLocation | null>(null);
  const [locating, setLocating] = useState(true);
  const [lastDetect, setLastDetect] = useState<DetectResult | null>(null);
  const userChose = useRef(false);

  const setLocation = useCallback((next: SearchLocation) => {
    userChose.current = true;
    setLocationState(next);
    saveLocation(next);
    setLastDetect(null);
    setLocating(false);
  }, []);

  useEffect(() => {
    let active = true;
    const startedAt = Date.now();
    const remaining = () => Math.max(0, LOCATE_DEADLINE_MS - (Date.now() - startedAt));
    const canApply = () => active && !userChose.current;

    const townsRequest = fetchTowns().catch(() => NO_TOWNS);
    townsRequest.then(({ data }) => {
      if (!active) return;
      setTowns(data);
      setLocationState((current) =>
        current?.source === "gps" && !current.townId ? locationFromCoords(data, current.latitude, current.longitude) : current
      );
    });

    const applyGps = (detected: Extract<DetectResult, { ok: true }>, townList: Town[]) => {
      const next = locationFromCoords(townList, detected.latitude, detected.longitude);
      setLocationState(next);
      saveLocation(next);
      setLastDetect(detected);
      setLocating(false);
    };

    const resolve = async () => {
      const detection = detectPosition(LATE_GPS_TIMEOUT_MS);
      const first = await Promise.race([detection, after(remaining(), null)]);
      if (!canApply()) return;

      const townResult = await Promise.race([townsRequest, after(remaining(), NO_TOWNS)]);
      if (!canApply()) return;

      if (first?.ok) {
        applyGps(first, townResult.data);
        return;
      }

      setLocationState(fallbackLocation(townResult));
      setLastDetect(first);
      setLocating(false);

      if (first) return;
      const late = await detection;
      if (!canApply()) return;
      if (!late.ok) {
        setLastDetect(late);
        return;
      }
      const { data } = await townsRequest;
      if (canApply()) applyGps(late, data);
    };

    resolve();
    return () => {
      active = false;
    };
  }, []);

  return {
    towns,
    location,
    locating,
    locationDenied: lastDetect?.ok === false && lastDetect.reason === "denied",
    setLocation,
  };
};
