"use client";

import { useEffect, useMemo, useState } from "react";
import type { Doctor } from "@/types";
import { fetchMeta } from "@/lib/api";

export const useSpecialties = (doctors: Doctor[]) => {
  const [fromMeta, setFromMeta] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    fetchMeta()
      .then(({ specialties }) => {
        if (active && Array.isArray(specialties)) setFromMeta(specialties);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const fromResults = useMemo(
    () => [...new Set(doctors.map((d) => d.specialty).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
    [doctors]
  );

  return fromMeta.length ? fromMeta : fromResults;
};
