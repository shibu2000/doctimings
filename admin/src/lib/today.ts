import type { Directory } from './directory';
import type { Doctor, Establishment, Override } from './types';
import { addDays, dayOfDate } from './time';

export type SessionStatus = 'scheduled' | 'changed' | 'extra' | 'away';

export interface DaySession {
  key: string;
  doctor: Doctor;
  establishment: Establishment;
  startTime: string;
  endTime: string;
  regular: { startTime: string; endTime: string }[];
  status: SessionStatus;
  override?: Override;
}

const hasHours = (o: Override): o is Override & { newStartTime: string; newEndTime: string } => Boolean(o.newStartTime && o.newEndTime);

export const sessionsOn = (directory: Directory, date: string): DaySession[] => {
  const day = dayOfDate(date);
  const list: DaySession[] = [];
  for (const doctor of directory.doctors.filter(d => d.isActive)) {
    for (const sitting of directory.sittingsOf(doctor)) {
      const { establishment } = sitting;
      const overrides = sitting.overrides.filter(o => o.date === date);
      const away = overrides.find(o => o.overrideType === 'unavailable');
      const changed = overrides.find(o => o.overrideType === 'changed');
      const regular = sitting.sessions.filter(s => s.isActive && s.dayOfWeek === day);
      const regularHours = regular.map(({ startTime, endTime }) => ({ startTime, endTime }));

      if (away) {
        for (const s of regular) {
          list.push({ key: `${s.id}-away`, doctor, establishment, startTime: s.startTime, endTime: s.endTime, regular: regularHours, status: 'away', override: away });
        }
      } else if (changed && hasHours(changed)) {
        list.push({ key: changed.id, doctor, establishment, startTime: changed.newStartTime, endTime: changed.newEndTime, regular: regularHours, status: 'changed', override: changed });
      } else {
        for (const s of regular) {
          list.push({ key: s.id, doctor, establishment, startTime: s.startTime, endTime: s.endTime, regular: regularHours, status: 'scheduled', override: changed });
        }
      }

      for (const extra of overrides.filter(o => o.overrideType === 'additional').filter(hasHours)) {
        list.push({ key: extra.id, doctor, establishment, startTime: extra.newStartTime, endTime: extra.newEndTime, regular: [], status: 'extra', override: extra });
      }
    }
  }
  return list.sort((a, b) => a.startTime.localeCompare(b.startTime) || a.doctor.fullName.localeCompare(b.doctor.fullName));
};

export const upcomingChanges = (directory: Directory, days: number) => {
  const until = addDays(directory.today.date, days);
  return directory.overrides.filter(o => o.date > directory.today.date && o.date <= until);
};

export const nowMinutesIst = () => {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
  const get = (type: string) => Number(parts.find(p => p.type === type)?.value ?? 0);
  return get('hour') * 60 + get('minute');
};
