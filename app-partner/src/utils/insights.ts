import { Eye, Navigation, Phone, Share2 } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { StatMetric, StatRange, StatTotals } from '../types';

export const STAT_RANGES: StatRange[] = [7, 30, 90];

export const FREE_RANGE: StatRange = 7;

export const METRICS: { key: StatMetric; label: string; unit: [string, string]; icon: LucideIcon; meaning: string }[] = [
  { key: 'views', label: 'Views', unit: ['view', 'views'], icon: Eye, meaning: 'A patient opened a doctor’s details' },
  { key: 'calls', label: 'Calls', unit: ['call', 'calls'], icon: Phone, meaning: 'A patient tapped to call' },
  { key: 'directions', label: 'Directions', unit: ['direction request', 'direction requests'], icon: Navigation, meaning: 'A patient asked for directions' },
  { key: 'shares', label: 'Shares', unit: ['share', 'shares'], icon: Share2, meaning: 'A patient shared the listing' },
];

export const metricInfo = (key: StatMetric) => METRICS.find(m => m.key === key) ?? METRICS[0];

const counter = new Intl.NumberFormat('en-IN');

export const formatCount = (value: number) => counter.format(value);

export const countWithUnit = (value: number, key: StatMetric) => `${formatCount(value)} ${metricInfo(key).unit[value === 1 ? 0 : 1]}`;

export const isAllZero = (totals: StatTotals) => totals.views + totals.calls + totals.directions + totals.shares === 0;

export type ChangeDirection = 'up' | 'down' | 'flat';

export interface Change {
  direction: ChangeDirection;
  label: string;
  spoken: string;
}

export const changeBetween = (current: number, previous: number): Change => {
  if (previous === 0) {
    return current === 0
      ? { direction: 'flat', label: 'No change', spoken: 'no change' }
      : { direction: 'up', label: 'New', spoken: 'new this period' };
  }
  const percent = Math.round(((current - previous) / previous) * 100);
  if (percent === 0) return { direction: 'flat', label: 'Same', spoken: 'about the same' };
  return percent > 0
    ? { direction: 'up', label: `+${percent}%`, spoken: `up ${percent} percent` }
    : { direction: 'down', label: `−${Math.abs(percent)}%`, spoken: `down ${Math.abs(percent)} percent` };
};

export const rangeLabel = (days: StatRange) => `Last ${days} days`;

export const previousLabel = (days: StatRange) => (days === 7 ? 'vs previous week' : `vs previous ${days} days`);

export const formatShortDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });

export const formatWeekday = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-IN', { weekday: 'short', timeZone: 'UTC' });
