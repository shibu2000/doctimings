import { LanguageCode, MyVisit, ReminderOption, VisitAlertType } from '../types';
import { ApiLiveUpdate, ApiOverride, istToday } from './doctorMapper';

const IST_OFFSET_MS = 330 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const MORNING_TIME = '07:00';
const EVENING_TIME = '19:00';

export const REMINDER_OPTIONS: ReminderOption[] = ['none', 'hour_before', 'morning_of', 'evening_before'];

export const istInstant = (date: string, time: string): Date => {
  const [year, month, day] = date.split('-').map(Number);
  const [hour, minute] = time.split(':').map(Number);
  return new Date(Date.UTC(year, month - 1, day, hour, minute) - IST_OFFSET_MS);
};

export const parseStartTime = (label: string): string | undefined => {
  const match = label.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (!match) return undefined;
  const hour = (Number(match[1]) % 12) + (match[3].toUpperCase() === 'PM' ? 12 : 0);
  return `${String(hour).padStart(2, '0')}:${match[2]}`;
};

export const visitStartTime = (visit: Pick<MyVisit, 'startTime' | 'visitTime'>) =>
  visit.startTime ?? parseStartTime(visit.visitTime);

export const reminderTime = (visitDate: string, startTime: string, option: ReminderOption): Date | null => {
  if (option === 'none') return null;
  const start = istInstant(visitDate, startTime);
  const at =
    option === 'hour_before'
      ? new Date(start.getTime() - HOUR_MS)
      : option === 'morning_of'
        ? istInstant(visitDate, MORNING_TIME)
        : new Date(istInstant(visitDate, EVENING_TIME).getTime() - 24 * HOUR_MS);
  return at.getTime() < start.getTime() ? at : null;
};

export const isFutureTime = (date: Date | null): date is Date => Boolean(date && date.getTime() > Date.now());

export const isUpcomingVisit = (visit: MyVisit, today = istToday().date) =>
  visit.status === 'planned' && visit.visitDate >= today;

export const hasPendingReminder = (visit: MyVisit) =>
  visit.status === 'planned' && Boolean(visit.notificationId && visit.reminderAt && Date.parse(visit.reminderAt) > Date.now());

const localeOf = (language: LanguageCode) => (language === 'bn' ? 'bn-IN' : 'en-IN');

export const formatVisitDate = (date: string, language: LanguageCode) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString(localeOf(language), {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC'
  });

export const formatDateTime = (value: string | number | Date, language: LanguageCode) =>
  new Date(value).toLocaleString(localeOf(language), {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'Asia/Kolkata'
  });

export interface VisitAlert {
  type: VisitAlertType;
  startTime?: string;
  endTime?: string;
  expectedAt?: string;
  reason?: string;
}

export const detectVisitAlerts = (
  visit: MyVisit,
  updates: { overrides: ApiOverride[]; live: ApiLiveUpdate[] },
  today = istToday().date
): VisitAlert[] => {
  const alerts: VisitAlert[] = [];
  const overrides = updates.overrides.filter(o => o.establishmentId === visit.establishmentId && o.date === visit.visitDate);
  const unavailable = overrides.find(o => o.overrideType === 'unavailable');
  if (unavailable) alerts.push({ type: 'unavailable', reason: unavailable.publicReason || undefined });
  const changed = overrides.find(o => o.overrideType === 'changed');
  if (changed && !unavailable) {
    alerts.push({
      type: 'changed',
      startTime: changed.newStartTime ?? undefined,
      endTime: changed.newEndTime ?? undefined,
      reason: changed.publicReason || undefined
    });
  }
  if (visit.visitDate === today && !unavailable) {
    const late = updates.live.find(l => l.establishmentId === visit.establishmentId && l.status === 'late');
    if (late) alerts.push({ type: 'late', expectedAt: late.expectedAt ?? undefined, reason: late.note || undefined });
  }
  return alerts;
};
