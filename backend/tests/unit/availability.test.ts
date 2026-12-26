import { describe, it, expect } from 'vitest';
import { sessionsOnDate } from '../../src/lib/availability.js';
import type * as schema from '../../src/db/schema.js';

type Schedule = typeof schema.schedules.$inferSelect;
type Override = typeof schema.scheduleOverrides.$inferSelect;

const date = '2027-01-04';

const schedule = (id: string, establishmentId: string, startTime: string, endTime: string, extra: Partial<Schedule> = {}): Schedule => ({
  id,
  doctorId: 'DOC-1',
  establishmentId,
  practiceLocationId: `LOC-${id}`,
  dayOfWeek: 'Monday',
  startTime,
  endTime,
  shiftName: 'Morning',
  roomNumber: '',
  tokenPolicy: 'First Come First Served',
  maxTokens: 30,
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
  ...extra
});

const override = (id: string, establishmentId: string, overrideType: string, times: [string, string] | null, publicReason = 'Note'): Override => ({
  id,
  doctorId: 'DOC-1',
  establishmentId,
  date,
  dayOfWeek: 'Monday',
  overrideType,
  standardShift: '',
  newStartTime: times?.[0] ?? null,
  newEndTime: times?.[1] ?? null,
  publicReason,
  internalNote: 'private',
  reportedBy: 'Desk',
  createdAt: new Date()
});

describe('sessionsOnDate', () => {
  it('replaces every regular session at the establishment with one changed window', () => {
    const result = sessionsOnDate(
      date,
      [schedule('A', 'EST-1', '09:00', '11:00'), schedule('B', 'EST-1', '17:00', '19:00'), schedule('C', 'EST-2', '12:00', '13:00')],
      [override('O1', 'EST-1', 'changed', ['10:00', '12:00'])]
    );
    expect(result.sessions).toEqual([
      { establishmentId: 'EST-1', startTime: '10:00', endTime: '12:00', shiftName: 'Changed hours', kind: 'changed' },
      { establishmentId: 'EST-2', startTime: '12:00', endTime: '13:00', shiftName: 'Morning', kind: 'regular' }
    ]);
  });

  it('ignores changed hours where the doctor has no regular session that day', () => {
    const result = sessionsOnDate(date, [schedule('A', 'EST-1', '09:00', '11:00')], [override('O1', 'EST-2', 'changed', ['10:00', '12:00'])]);
    expect(result.sessions.map(s => s.establishmentId)).toEqual(['EST-1']);
  });

  it('never repeats the same session', () => {
    const result = sessionsOnDate(
      date,
      [schedule('A', 'EST-1', '09:00', '11:00'), schedule('B', 'EST-1', '09:00', '11:00')],
      [override('O1', 'EST-1', 'additional', ['09:00', '11:00'], 'Same'), override('O2', 'EST-1', 'additional', ['15:00', '16:00'], 'Same')]
    );
    expect(result.sessions.map(s => `${s.startTime}-${s.kind}`)).toEqual(['09:00-regular', '15:00-extra']);
    expect(result.notes).toEqual(['Same']);
  });

  it('drops regular and changed sessions on a day marked not available', () => {
    const result = sessionsOnDate(
      date,
      [schedule('A', 'EST-1', '09:00', '11:00'), schedule('B', 'EST-1', '17:00', '19:00', { isActive: false })],
      [override('O1', 'EST-1', 'unavailable', null), override('O2', 'EST-1', 'changed', ['10:00', '12:00'])]
    );
    expect(result.sessions).toEqual([]);
    expect(result.hadRegularSessions).toBe(true);
  });
});
