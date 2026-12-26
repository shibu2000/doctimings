"use client";

import { useEffect, useEffectEvent } from "react";
import type { LiveResponse } from "@/types";
import { fetchLive } from "@/lib/api";

const POLL_MS = 60000;
const FOCUS_COOLDOWN_MS = 15000;

export const useLivePolling = (onUpdate: (feed: LiveResponse) => void, enabled: boolean) => {
  const deliver = useEffectEvent(onUpdate);

  useEffect(() => {
    if (!enabled) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    let controller: AbortController | null = null;
    let lastPoll = Date.now();

    const poll = async () => {
      controller?.abort();
      const current = new AbortController();
      controller = current;
      lastPoll = Date.now();
      try {
        const feed = await fetchLive(current.signal);
        if (!current.signal.aborted) deliver(feed);
      } catch {
        return;
      }
    };

    const start = () => {
      clearInterval(timer);
      timer = setInterval(poll, POLL_MS);
    };

    const stop = () => {
      clearInterval(timer);
      timer = undefined;
      controller?.abort();
    };

    const resume = () => {
      if (document.hidden) return;
      if (Date.now() - lastPoll >= FOCUS_COOLDOWN_MS) poll();
      start();
    };

    const onVisibility = () => (document.hidden ? stop() : resume());

    if (!document.hidden) start();
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("focus", resume);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("focus", resume);
    };
  }, [enabled]);
};
