import { AvailabilityStatus, DoctorScheduleSlot, PracticeLocation, SessionWindow, TemporaryOverride } from '../types';
import { DAYS, dayNameOf, formatRange, minutesNowInIndia, toMinutes, todayInIndia } from './date';

export const STALE_AFTER_DAYS = 45;

export interface TodayStatus {
  status: AvailabilityStatus;
  label: string;
  detail?: string;
}

export const sortSlots = (slots: DoctorScheduleSlot[]) =>
  [...slots].sort(
    (a, b) => DAYS.indexOf(a.dayOfWeek) - DAYS.indexOf(b.dayOfWeek) || a.startTime.localeCompare(b.startTime)
  );

export const doctorSlots = (schedules: DoctorScheduleSlot[], doctorId: string, establishmentId?: string) =>
  sortSlots(
    schedules.filter(s => s.doctorId === doctorId && s.isActive && (!establishmentId || s.establishmentId === establishmentId))
  );

export const regularSessionsOn = (slots: DoctorScheduleSlot[], iso: string) => {
  const day = dayNameOf(iso);
  return slots.filter(s => s.dayOfWeek === day).sort((a, b) => a.startTime.localeCompare(b.startTime));
};

export const weeklySummary = (slots: DoctorScheduleSlot[]) => {
  const groups = new Map<string, DoctorScheduleSlot[]>();
  for (const slot of sortSlots(slots)) {
    const key = `${slot.startTime}-${slot.endTime}`;
    groups.set(key, [...(groups.get(key) ?? []), slot]);
  }
  return [...groups.values()].map(group => {
    const days = group.map(s => s.dayOfWeek.slice(0, 3));
    return `${days.join(', ')} · ${formatRange(group[0].startTime, group[0].endTime)}`;
  });
};

export const roomLabel = (slot: DoctorScheduleSlot, locations: PracticeLocation[]) => {
  const room = locations.find(l => l.id === slot.practiceLocationId);
  if (!room) return slot.locationName || slot.roomNumber || '';
  const name = room.roomDesignation && room.roomDesignation !== room.name ? `${room.name} (${room.roomDesignation})` : room.name;
  return [name, room.floor].filter(Boolean).join(' · ');
};

export const roomsFor = (slots: DoctorScheduleSlot[], locations: PracticeLocation[]) =>
  [...new Set(slots.map(s => roomLabel(s, locations)).filter(Boolean))];

export const sessionsOn = (
  schedules: DoctorScheduleSlot[],
  overrides: TemporaryOverride[],
  doctorId: string,
  establishmentId: string,
  iso = todayInIndia()
): SessionWindow[] => {
  const own = overrides.filter(o => o.doctorId === doctorId && o.establishmentId === establishmentId && o.overrideDate === iso);
  if (own.some(o => o.overrideType === 'unavailable')) return [];
  const regular = regularSessionsOn(
    schedules.filter(s => s.doctorId === doctorId && s.establishmentId === establishmentId && s.isActive),
    iso
  );
  const changed = own.find(o => o.overrideType === 'changed' && o.startTime && o.endTime);
  const windows: SessionWindow[] = [
    ...(changed && regular.length
      ? [{ start: changed.startTime!, end: changed.endTime!, kind: 'changed' as const }]
      : regular.map(s => ({ start: s.startTime, end: s.endTime, kind: 'regular' as const }))),
    ...own
      .filter(o => o.overrideType === 'additional' && o.startTime && o.endTime)
      .map(o => ({ start: o.startTime!, end: o.endTime!, kind: 'extra' as const })),
  ];
  const unique = new Map(windows.map(w => [`${w.start}-${w.end}`, w]));
  return [...unique.values()].sort((a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end));
};

export const currentOrNextSession = (sessions: SessionWindow[], now = minutesNowInIndia()) =>
  sessions.find(w => toMinutes(w.end) > now) ?? sessions[sessions.length - 1];

export const todayStatus = (
  slots: DoctorScheduleSlot[],
  overrides: TemporaryOverride[],
  doctorId: string,
  establishmentId: string
): TodayStatus => {
  const today = todayInIndia();
  const away = overrides.some(
    o => o.doctorId === doctorId && o.establishmentId === establishmentId && o.overrideDate === today && o.overrideType === 'unavailable'
  );
  if (away) return { status: 'not_available', label: 'Not available today' };

  const windows = sessionsOn(slots, overrides, doctorId, establishmentId, today);
  if (!windows.length) return { status: 'unknown', label: 'No session today' };

  const now = minutesNowInIndia();
  const current = windows.find(w => toMinutes(w.start) <= now && now < toMinutes(w.end));
  const next = windows.find(w => toMinutes(w.start) > now);
  const detail = windows.map(w => formatRange(w.start, w.end)).join(', ');

  if (windows.some(w => w.kind === 'changed')) return { status: 'delayed', label: 'Timing changed today', detail };
  if (current) return { status: 'available_today', label: 'In chamber now', detail };
  if (next) return { status: 'scheduled_today', label: 'Later today', detail };
  return { status: 'unknown', label: 'Done for today', detail };
};
