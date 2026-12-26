"use client";

import { useSyncExternalStore } from "react";

const TICK_MS = 30000;
const listeners = new Set<() => void>();
let now = 0;
let timer: ReturnType<typeof setInterval> | undefined;

const tick = () => {
  now = Date.now();
  listeners.forEach((listener) => listener());
};

const onVisibility = () => {
  if (!document.hidden) tick();
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  if (!timer) {
    now = Date.now();
    timer = setInterval(tick, TICK_MS);
    document.addEventListener("visibilitychange", onVisibility);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size || !timer) return;
    clearInterval(timer);
    timer = undefined;
    document.removeEventListener("visibilitychange", onVisibility);
  };
};

const getSnapshot = () => now || (now = Date.now());
const getServerSnapshot = () => 0;

export const useNow = () => useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
