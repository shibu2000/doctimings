import type * as schema from '../db/schema.js';
import { dayOfDate } from './time.js';

type Schedule = typeof schema.schedules.$inferSelect;
type Override = typeof schema.scheduleOverrides.$inferSelect;

export interface DaySession {
  establishmentId: string;
  startTime: string;
  endTime: string;
  shiftName: string;
  kind: 'regular' | 'changed' | 'extra';
}

export const sessionsOnDate = (date: string, schedules: Schedule[], overrides: Override[]) => {
  const day = dayOfDate(date);
  const dayOverrides = overrides.filter(o => o.date === date);
  const regular = schedules.filter(s => s.isActive && s.dayOfWeek === day);
  const cancelled = new Set(dayOverrides.filter(o => o.overrideType === 'unavailable').map(o => o.establishmentId));
  const changed = new Map(
    dayOverrides
      .filter(o => o.overrideType === 'changed' && o.newStartTime && o.newEndTime)
      .map(o => [o.establishmentId, o])
  );

  const sessions = new Map<string, DaySession>();
  const add = (session: DaySession) => {
    const key = `${session.establishmentId}|${session.startTime}|${session.endTime}`;
    if (!sessions.has(key)) sessions.set(key, session);
  };

  for (const s of regular) {
    if (cancelled.has(s.establishmentId)) continue;
    const change = changed.get(s.establishmentId);
    add(
      change
        ? { establishmentId: s.establishmentId, startTime: change.newStartTime!, endTime: change.newEndTime!, shiftName: 'Changed hours', kind: 'changed' }
        : { establishmentId: s.establishmentId, startTime: s.startTime, endTime: s.endTime, shiftName: s.shiftName, kind: 'regular' }
    );
  }
  for (const o of dayOverrides) {
    if (o.overrideType === 'additional' && o.newStartTime && o.newEndTime) {
      add({ establishmentId: o.establishmentId, startTime: o.newStartTime, endTime: o.newEndTime, shiftName: 'Extra session', kind: 'extra' });
    }
  }

  return {
    sessions: [...sessions.values()].sort((a, b) => a.startTime.localeCompare(b.startTime) || a.endTime.localeCompare(b.endTime)),
    hadRegularSessions: regular.length > 0,
    notes: [...new Set(dayOverrides.map(o => o.publicReason).filter(Boolean))]
  };
};
