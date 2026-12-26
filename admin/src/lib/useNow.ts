import { useEffect, useState } from 'react';
import { nowMinutesIst } from './today';

export const useNowMinutesIst = (intervalMs = 15_000) => {
  const [now, setNow] = useState(nowMinutesIst);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(nowMinutesIst()), intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs]);
  return now;
};
