import { Eye, Navigation, Phone, Share2, type LucideIcon } from 'lucide-react';
import type { StatDays, StatTotals } from './types';

export type Metric = keyof StatTotals;

export const METRICS: { key: Metric; label: string; singular: string; icon: LucideIcon; hint: string }[] = [
  { key: 'views', label: 'Profile views', singular: 'view', icon: Eye, hint: 'Patients who opened a doctor’s details' },
  { key: 'calls', label: 'Calls', singular: 'call', icon: Phone, hint: 'Taps on the call button' },
  { key: 'directions', label: 'Directions', singular: 'direction request', icon: Navigation, hint: 'Taps on get directions' },
  { key: 'shares', label: 'Shares', singular: 'share', icon: Share2, hint: 'Times a listing was shared' }
];

export const RANGES: { value: `${StatDays}`; label: string }[] = [
  { value: '7', label: '7 days' },
  { value: '30', label: '30 days' },
  { value: '90', label: '90 days' }
];

export const parseDays = (value: string | null): StatDays => (value === '30' ? 30 : value === '90' ? 90 : 7);

const numberFormat = new Intl.NumberFormat('en-IN');

export const formatCount = (value: number) => numberFormat.format(value);

export const plural = (count: number, word: string) => `${formatCount(count)} ${word}${count === 1 ? '' : 's'}`;

export type Change = { direction: 'up' | 'down' | 'flat'; label: string };

export const changeBetween = (current: number, previous: number): Change => {
  if (current === previous) return { direction: 'flat', label: 'No change' };
  if (previous === 0) return { direction: 'up', label: 'Up from 0' };
  const pct = ((current - previous) / previous) * 100;
  const rounded = Math.abs(pct) >= 10 ? Math.round(Math.abs(pct)) : Math.round(Math.abs(pct) * 10) / 10;
  return { direction: pct > 0 ? 'up' : 'down', label: `${rounded}%` };
};
