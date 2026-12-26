import { DayOfWeek } from '../types';

const istParts = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export const DAYS: DayOfWeek[] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

const nowInIndia = () => Object.fromEntries(istParts.formatToParts(new Date()).map(p => [p.type, p.value]));

export const todayInIndia = () => {
  const p = nowInIndia();
  return `${p.year}-${p.month}-${p.day}`;
};

export const minutesNowInIndia = () => {
  const p = nowInIndia();
  return Number(p.hour) * 60 + Number(p.minute);
};

export const addDaysIso = (iso: string, days: number) => {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};

export const dayNameOf = (iso: string): DayOfWeek => DAYS[(new Date(`${iso}T00:00:00Z`).getUTCDay() + 6) % 7];

export const isValidTime = (time: string) => TIME_PATTERN.test(time);

export const toMinutes = (time: string) => {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
};

export const fromMinutes = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

export const shiftTime = (time: string, minutes: number) => {
  const total = toMinutes(time) + minutes;
  return total >= 0 && total < 24 * 60 ? fromMinutes(total) : null;
};

export const formatTime12 = (time: string) => {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time);
  if (!match) return time;
  const h = Number(match[1]);
  return `${h % 12 === 0 ? 12 : h % 12}:${match[2]} ${h >= 12 ? 'PM' : 'AM'}`;
};

export const formatRange = (start: string, end: string) => `${formatTime12(start)} – ${formatTime12(end)}`;

export const formatDayLabel = (iso: string, today = todayInIndia()) => {
  if (iso === today) return 'Today';
  if (iso === addDaysIso(today, 1)) return 'Tomorrow';
  if (iso === addDaysIso(today, -1)) return 'Yesterday';
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
};

export const daysSince = (timestamp?: string) => {
  if (!timestamp) return null;
  const then = new Date(timestamp).getTime();
  if (Number.isNaN(then)) return null;
  return Math.max(0, Math.floor((Date.now() - then) / 86400000));
};

export const formatLastChecked = (timestamp?: string) => {
  const days = daysSince(timestamp);
  if (days === null) return 'Never checked';
  if (days === 0) return 'Checked today';
  if (days === 1) return 'Checked yesterday';
  return `Checked ${days} days ago`;
};

export const formatFullDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

export const daysBetween = (fromIso: string, toIso: string) =>
  Math.round((Date.parse(`${toIso}T00:00:00Z`) - Date.parse(`${fromIso}T00:00:00Z`)) / 86400000);

export const formatUpdatedAgo = (timestamp: string, now = Date.now()) => {
  const then = Date.parse(timestamp);
  if (Number.isNaN(then)) return '';
  const minutes = Math.max(0, Math.floor((now - then) / 60000));
  if (minutes < 1) return 'Updated just now';
  if (minutes < 60) return `Updated ${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  return `Updated ${hours} ${hours === 1 ? 'hr' : 'hrs'} ago`;
};
