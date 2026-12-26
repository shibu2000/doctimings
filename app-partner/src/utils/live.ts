import { LivePatch, LiveStatus, LiveUpdate, SessionWindow } from '../types';
import { fromMinutes, minutesNowInIndia, toMinutes, todayInIndia } from './date';
import { currentOrNextSession } from './schedule';

export const LIVE_POLL_MS = 30000;

export const NOTE_LIMIT = 140;

export const LATE_STEPS = [15, 30, 45, 60];

export const liveKey = (doctorId: string, establishmentId: string) => `${doctorId}|${establishmentId}`;

export const STATUS_TEXT: Record<LiveStatus, string> = {
  arrived: 'In chamber',
  late: 'Running late',
  left: 'Left for the day',
};

export const mergeLive = (
  row: LiveUpdate | null,
  patch: LivePatch,
  sitting: { doctorId: string; establishmentId: string; updatedBy: string }
): LiveUpdate | null => {
  const status = patch.status ?? row?.status;
  if (!status) return row;
  return {
    id: row?.id ?? `pending-${sitting.doctorId}`,
    doctorId: sitting.doctorId,
    establishmentId: sitting.establishmentId,
    date: row?.date ?? todayInIndia(),
    status,
    expectedAt: status === 'late' ? patch.expectedAt ?? row?.expectedAt ?? null : null,
    currentToken: patch.advanceToken
      ? (row?.currentToken ?? 0) + 1
      : patch.currentToken !== undefined
        ? patch.currentToken
        : row?.currentToken ?? null,
    tokensFull: patch.tokensFull ?? row?.tokensFull ?? false,
    note: patch.note ?? (row && status !== row.status ? '' : row?.note ?? ''),
    updatedBy: sitting.updatedBy,
    updatedAt: new Date().toISOString(),
  };
};

export const newerOf = (a: LiveUpdate | null, b: LiveUpdate) => (!a || Date.parse(b.updatedAt) >= Date.parse(a.updatedAt) ? b : a);

export const lateOptions = (sessions: SessionWindow[], now = minutesNowInIndia()) => {
  const session = currentOrNextSession(sessions, now);
  const from = Math.max(session ? toMinutes(session.start) : 0, Math.ceil(now / 5) * 5);
  return LATE_STEPS.map(step => ({ step, time: from + step < 24 * 60 ? fromMinutes(from + step) : null }));
};
