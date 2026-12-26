import type { DoctorInput, EstablishmentInput } from './api';
import type { CsvRecord } from './csv';
import type { Directory } from './directory';
import { DAYS, type Day, type Meta, type Session } from './types';

export type ImportKind = 'establishments' | 'doctors';

export interface ImportRow<T> {
  line: number;
  cells: Record<string, string>;
  label: string;
  input: T | null;
  errors: string[];
  duplicate: string | null;
}

export type DoctorImport = DoctorInput & { sittings: { establishmentId: string; sessions: Session[] }[] };

export const COLUMNS: Record<ImportKind, string[]> = {
  establishments: ['name', 'type', 'district', 'subDistrict', 'address', 'pinCode', 'phone', 'latitude', 'longitude'],
  doctors: ['fullName', 'specialty', 'registrationNumber', 'qualifications', 'experienceYears', 'primaryPhone', 'languages', 'establishment', 'days', 'startTime', 'endTime']
};

const REQUIRED: Record<ImportKind, string[]> = {
  establishments: ['name', 'district', 'address', 'pinCode', 'latitude', 'longitude'],
  doctors: ['fullName', 'specialty']
};

export const columnKey = (column: string) => column.toLowerCase();

export const missingColumns = (kind: ImportKind, keys: string[]) => REQUIRED[kind].filter(c => !keys.includes(columnKey(c)));

const PIN = /^[1-9][0-9]{5}$/;
const TIME = /^([01]?\d|2[0-3]):([0-5]\d)$/;

const DAY_ALIASES: Record<string, Day> = Object.fromEntries(
  DAYS.flatMap(day => {
    const lower = day.toLowerCase();
    return [lower, lower.slice(0, 3), lower.slice(0, 4)].map(alias => [alias, day] as const);
  })
);

export const normalizeName = (name: string) =>
  name
    .toLowerCase()
    .replace(/^dr(\.\s*|\s+)/, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

const findIn = (list: string[], value: string) => list.find(item => item.toLowerCase() === value.trim().toLowerCase());

export const parseDayList = (value: string): { days: Day[]; error?: string } => {
  const text = value.trim().toLowerCase();
  if (!text) return { days: [] };
  if (['daily', 'everyday', 'every day', 'all'].includes(text)) return { days: [...DAYS] };
  const days = new Set<Day>();
  for (const token of text.split(/[;,|/]+/).map(t => t.trim()).filter(Boolean)) {
    const range = token.split(/\s*[-–]\s*/);
    if (range.length === 2) {
      const [from, to] = range.map(r => DAY_ALIASES[r]);
      if (!from || !to) return { days: [], error: `Unknown day range “${token}”` };
      const start = DAYS.indexOf(from);
      const length = ((DAYS.indexOf(to) - start + 7) % 7) + 1;
      for (let i = 0; i < length; i++) days.add(DAYS[(start + i) % 7]);
    } else {
      const day = DAY_ALIASES[token];
      if (!day) return { days: [], error: `Unknown day “${token}”` };
      days.add(day);
    }
  }
  return { days: DAYS.filter(d => days.has(d)) };
};

const parseTime = (value: string) => {
  const match = TIME.exec(value.trim());
  return match ? `${match[1].padStart(2, '0')}:${match[2]}` : null;
};

const parseNumber = (value: string) => (value.trim() === '' ? NaN : Number(value.trim()));

export const validateEstablishments = (records: CsvRecord[], meta: Meta, directory: Directory): ImportRow<EstablishmentInput>[] => {
  const existing = new Map(directory.establishments.map(e => [`${normalizeName(e.name)}|${e.pinCode}`, e.name]));
  const seen = new Map<string, number>();

  return records.map(({ line, cells }) => {
    const get = (column: string) => (cells[columnKey(column)] ?? '').trim();
    const errors: string[] = [];
    const name = get('name');
    const pinCode = get('pinCode').replace(/\s/g, '');
    const latitude = parseNumber(get('latitude'));
    const longitude = parseNumber(get('longitude'));
    const typeValue = get('type');
    const type = typeValue ? findIn(meta.establishmentTypes, typeValue) : 'Doctor Chamber';

    if (name.length < 2) errors.push('Name is required');
    if (!type) errors.push(`Type “${typeValue}” is not one of: ${meta.establishmentTypes.join(', ')}`);
    if (get('district').length < 2) errors.push('District is required');
    if (get('address').length < 3) errors.push('Address is required');
    if (!PIN.test(pinCode)) errors.push('PIN code must be 6 digits and not start with 0');
    if (!(latitude >= -90 && latitude <= 90)) errors.push('Latitude must be a number between -90 and 90');
    if (!(longitude >= -180 && longitude <= 180)) errors.push('Longitude must be a number between -180 and 180');

    const key = `${normalizeName(name)}|${pinCode}`;
    const duplicate = existing.has(key)
      ? `Already listed as “${existing.get(key)}”`
      : seen.has(key)
        ? `Same as row ${seen.get(key)} in this file`
        : null;
    if (name && !seen.has(key)) seen.set(key, line);

    return {
      line,
      cells,
      label: name || `Row ${line}`,
      errors,
      duplicate,
      input: errors.length
        ? null
        : {
            name,
            type: type!,
            district: get('district'),
            subDistrict: get('subDistrict'),
            address: get('address'),
            pinCode,
            phone: get('phone'),
            proprietorName: '',
            licenseNumber: '',
            latitude,
            longitude
          }
    };
  });
};

export const validateDoctors = (records: CsvRecord[], meta: Meta, directory: Directory): ImportRow<DoctorImport>[] => {
  const byName = new Map(directory.doctors.map(d => [normalizeName(d.fullName), d.fullName]));
  const byRegistration = new Map(
    directory.doctors.filter(d => d.registrationNumber.trim()).map(d => [d.registrationNumber.trim().toLowerCase(), d.fullName])
  );
  const seenNames = new Map<string, number>();
  const seenRegistrations = new Map<string, number>();

  const resolveEstablishment = (value: string) => {
    const byId = directory.establishment(value);
    if (byId) return { id: byId.id };
    const matches = directory.establishments.filter(e => e.name.trim().toLowerCase() === value.toLowerCase());
    if (matches.length === 1) return { id: matches[0].id };
    if (matches.length > 1) return { error: `“${value}” matches ${matches.length} establishments; use the establishment ID instead` };
    return { error: `No establishment found with ID or name “${value}”` };
  };

  return records.map(({ line, cells }) => {
    const get = (column: string) => (cells[columnKey(column)] ?? '').trim();
    const errors: string[] = [];
    const fullName = get('fullName');
    const specialtyValue = get('specialty');
    const specialty = findIn(meta.specialties, specialtyValue);
    const registrationNumber = get('registrationNumber');
    const experienceValue = get('experienceYears');
    const experienceYears = experienceValue ? Number(experienceValue) : 0;
    const languages = get('languages').split(/[;|]/).map(l => l.trim()).filter(Boolean);
    const establishmentValue = get('establishment');
    const { days, error: dayError } = parseDayList(get('days'));
    const startValue = get('startTime');
    const endValue = get('endTime');
    const startTime = parseTime(startValue);
    const endTime = parseTime(endValue);
    const hasTiming = Boolean(get('days') || startValue || endValue);

    if (normalizeName(fullName).length < 2) errors.push('Doctor name is required');
    if (!specialty) errors.push(specialtyValue ? `Specialty “${specialtyValue}” is not in the list` : 'Specialty is required');
    if (experienceValue && !(Number.isInteger(experienceYears) && experienceYears >= 0 && experienceYears <= 65)) {
      errors.push('Experience must be whole years between 0 and 65');
    }
    if (languages.length > 10) errors.push('At most 10 languages');

    const establishment = establishmentValue ? resolveEstablishment(establishmentValue) : null;
    if (establishment?.error) errors.push(establishment.error);
    if (hasTiming) {
      if (!establishmentValue) errors.push('Add an establishment for these timings');
      if (dayError) errors.push(dayError);
      else if (!days.length) errors.push('Days are required when timings are given');
      if (!startTime) errors.push('Start time must be HH:mm (24-hour)');
      if (!endTime) errors.push('End time must be HH:mm (24-hour)');
      if (startTime && endTime && endTime <= startTime) errors.push('End time must be after start time');
    }

    const nameKey = normalizeName(fullName);
    const registrationKey = registrationNumber.toLowerCase();
    const duplicate =
      (registrationKey && byRegistration.has(registrationKey) && `Registration number already used by ${byRegistration.get(registrationKey)}`) ||
      (byName.has(nameKey) && `Already listed as ${byName.get(nameKey)}`) ||
      (registrationKey && seenRegistrations.has(registrationKey) && `Same registration number as row ${seenRegistrations.get(registrationKey)}`) ||
      (seenNames.has(nameKey) && `Same name as row ${seenNames.get(nameKey)}`) ||
      null;
    if (nameKey && !seenNames.has(nameKey)) seenNames.set(nameKey, line);
    if (registrationKey && !seenRegistrations.has(registrationKey)) seenRegistrations.set(registrationKey, line);

    const sessions: Session[] = hasTiming && startTime && endTime ? days.map(dayOfWeek => ({ dayOfWeek, startTime, endTime })) : [];

    return {
      line,
      cells,
      label: fullName || `Row ${line}`,
      errors,
      duplicate,
      input: errors.length
        ? null
        : {
            fullName,
            specialty: specialty!,
            registrationNumber,
            qualifications: get('qualifications'),
            experienceYears,
            primaryPhone: get('primaryPhone'),
            languages: languages.length ? languages : ['Bengali', 'English'],
            sittings: establishment?.id ? [{ establishmentId: establishment.id, sessions }] : []
          }
    };
  });
};
