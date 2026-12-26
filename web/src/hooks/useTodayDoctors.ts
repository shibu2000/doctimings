"use client";

import { useMemo, useState } from "react";
import type { Doctor, LiveResponse } from "@/types";
import { istDate, withTodayAvailability } from "@/lib/availability";
import { mergeLive } from "@/lib/live";
import { useLivePolling } from "@/hooks/useLivePolling";
import { useNow } from "@/hooks/useNow";

export const useTodayDoctors = (doctors: Doctor[]) => {
  const [feed, setFeed] = useState<LiveResponse | null>(null);
  useLivePolling(setFeed, true);
  const now = useNow();

  const today = useMemo(() => {
    if (!now) return null;
    const at = new Date(now);
    const date = istDate(at);
    const list = doctors.map((doctor) =>
      withTodayAvailability({ ...doctor, live: (doctor.live ?? []).filter((l) => istDate(new Date(l.updatedAt)) === date) }, at)
    );
    return feed ? mergeLive(list, feed) : list;
  }, [doctors, feed, now]);

  return { today, now };
};
