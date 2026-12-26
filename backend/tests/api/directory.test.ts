import { describe, it, expect, beforeAll } from 'vitest';
import { app } from '../../src/index.js';
import { call, staffAuth } from '../helpers.js';
import { addDays, istNow, nextDateFor } from '../../src/lib/time.js';
import { KNOWN_TOWNS } from '../../src/data/knownTowns.js';

const PRIVATE_FIELDS = ['primaryPhone', 'email', 'licenseNumber', 'proprietorName', 'plan', 'internalNote', 'reportedBy'];
const nextMonday = nextDateFor('Monday', addDays(istNow().date, 1));

let hiddenDoctorId = '';
let closedId = '';

const findPrivateField = (value: unknown): string | undefined => {
  if (Array.isArray(value)) return value.map(findPrivateField).find(Boolean);
  if (value && typeof value === 'object') {
    for (const [key, inner] of Object.entries(value)) {
      if (PRIVATE_FIELDS.includes(key)) return key;
      const nested = findPrivateField(inner);
      if (nested) return nested;
    }
  }
  return undefined;
};

const serialized = (value: unknown) => JSON.stringify(value);

beforeAll(async () => {
  const hidden = await call('POST', '/doctors', {
    headers: staffAuth(),
    body: {
      fullName: 'Dr. Hidden Directory',
      specialty: 'ENT',
      primaryPhone: '9000000098',
      verificationStatus: 'Needs Review',
      sittings: [{ establishmentId: 'EST-KHP-01', sessions: [{ dayOfWeek: 'Monday', startTime: '06:00', endTime: '07:00' }] }]
    }
  });
  hiddenDoctorId = hidden.body.data.id;

  const closed = await call('POST', '/establishments', {
    headers: staffAuth(),
    body: { name: 'Closed Directory Chamber', address: 'Old Road, Khirpai', district: 'Paschim Medinipur', pinCode: '721232', latitude: 22.71, longitude: 87.62, isActive: false }
  });
  closedId = closed.body.data.id;
  await call('PUT', `/doctors/DOC-WB-01/sittings/${closedId}`, {
    headers: staffAuth(),
    body: { sessions: [{ dayOfWeek: 'Tuesday', startTime: '10:00', endTime: '11:00' }] }
  });

  await call('POST', '/schedules/overrides', {
    headers: staffAuth(),
    body: { doctorId: 'DOC-WB-01', establishmentId: 'EST-KHP-01', date: nextMonday, overrideType: 'unavailable', publicReason: 'Away', internalNote: 'secret note' }
  });
});

describe('directory index', () => {
  it('lists only public records with town ids shared with /locations/towns', async () => {
    const res = await app.request('/api/v1/directory');
    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toBe('public, s-maxage=600, stale-while-revalidate=3600');
    const { data } = await res.json();

    const towns = (await call('GET', '/locations/towns')).body.data;
    expect(data.towns.map((t: { id: string }) => t.id).sort()).toEqual(towns.map((t: { id: string }) => t.id).sort());

    const townIds = new Set(data.towns.map((t: { id: string }) => t.id));
    expect(data.doctors.some((d: { id: string }) => d.id === hiddenDoctorId)).toBe(false);
    expect(data.establishments.some((e: { id: string }) => e.id === closedId)).toBe(false);
    for (const e of data.establishments) expect(townIds.has(e.townId)).toBe(true);
    for (const d of data.doctors) for (const id of d.townIds) expect(townIds.has(id)).toBe(true);

    const doctor = data.doctors.find((d: { id: string }) => d.id === 'DOC-WB-01');
    expect(doctor.establishmentIds).toContain('EST-KHP-01');
    expect(doctor.establishmentIds).not.toContain(closedId);
    expect(doctor.townIds).toContain('khirpai');

    expect(findPrivateField(data)).toBeUndefined();
    expect(serialized(data)).not.toContain('Dr. Hidden Directory');
  });

  it('includes Bengali names and specialty counts per town', async () => {
    const { data } = (await call('GET', '/directory')).body;
    const khirpai = data.towns.find((t: { id: string }) => t.id === 'khirpai');
    expect(khirpai.nameBn).toBe('ক্ষীরপাই');
    expect(khirpai.specialties.reduce((sum: number, s: { count: number }) => sum + s.count, 0)).toBe(khirpai.doctorCount);
    for (const t of data.towns) expect(t).toHaveProperty('nameBn');
  });
});

describe('directory town', () => {
  it('returns the town with visible doctors, their timings and establishments', async () => {
    const res = await call('GET', '/directory/towns/khirpai');
    expect(res.status).toBe(200);
    const { town, doctors, establishments } = res.body.data;
    expect(town).toMatchObject({ id: 'khirpai', name: 'Khirpai', nameBn: 'ক্ষীরপাই', district: 'Paschim Medinipur' });
    expect(doctors.some((d: { id: string }) => d.id === hiddenDoctorId)).toBe(false);
    expect(establishments.some((e: { id: string }) => e.id === closedId)).toBe(false);

    const doctor = doctors.find((d: { id: string }) => d.id === 'DOC-WB-01');
    expect(doctor.establishments.map((e: { id: string }) => e.id)).toContain('EST-KHP-01');
    expect(doctor.affiliatedEstablishmentIds).not.toContain(closedId);
    expect(doctor.schedules.length).toBeGreaterThan(0);
    expect(doctor.schedules.every((s: { establishmentId: string }) => s.establishmentId !== closedId)).toBe(true);
    expect(doctor.overrides.some((o: { date: string }) => o.date === nextMonday)).toBe(true);
    expect(Array.isArray(doctor.live)).toBe(true);

    expect(findPrivateField(res.body.data)).toBeUndefined();
    expect(serialized(res.body.data)).not.toContain('secret note');
  });

  it('filters by specialty case-insensitively and returns an empty list for unknown ones', async () => {
    const all = (await call('GET', '/directory/towns/khirpai')).body.data;
    const name = all.doctors.find((d: { id: string }) => d.id === 'DOC-WB-01').specialty;

    const filtered = await call('GET', `/directory/towns/khirpai?specialty=${encodeURIComponent(name.toUpperCase())}`);
    expect(filtered.status).toBe(200);
    expect(filtered.body.data.specialty).toBe(name);
    expect(filtered.body.data.doctors.length).toBeGreaterThan(0);
    expect(filtered.body.data.doctors.every((d: { specialty: string }) => d.specialty === name)).toBe(true);
    expect(filtered.body.data.town.doctorCount).toBe(all.town.doctorCount);

    const unknown = await call('GET', '/directory/towns/khirpai?specialty=Astrology');
    expect(unknown.status).toBe(200);
    expect(unknown.body.data.specialty).toBeNull();
    expect(unknown.body.data.doctors).toEqual([]);
    expect(unknown.body.data.establishments).toEqual([]);
  });

  it('returns 404 for an unknown town and for a town with no public establishments', async () => {
    expect((await call('GET', '/directory/towns/atlantis')).status).toBe(404);
    expect((await call('GET', '/directory/towns/gopiballavpur')).status).toBe(404);
  });
});

describe('directory establishment', () => {
  it('returns the public establishment with its visible doctors and town', async () => {
    const res = await call('GET', '/directory/establishments/EST-KHP-01');
    expect(res.status).toBe(200);
    const data = res.body.data;
    expect(data).toMatchObject({ id: 'EST-KHP-01', townId: 'khirpai', town: { id: 'khirpai', nameBn: 'ক্ষীরপাই' } });
    expect(data.phone).toBeTruthy();
    expect(data.doctors.some((d: { id: string }) => d.id === hiddenDoctorId)).toBe(false);
    expect(data.doctorCount).toBe(data.doctors.length);

    const doctor = data.doctors.find((d: { id: string }) => d.id === 'DOC-WB-01');
    expect(doctor.affiliatedEstablishmentIds).not.toContain(closedId);
    expect(doctor.schedules.every((s: { establishmentId: string }) => s.establishmentId === 'EST-KHP-01')).toBe(true);
    expect(doctor.overrides.some((o: { date: string }) => o.date === nextMonday)).toBe(true);

    expect(findPrivateField(data)).toBeUndefined();
    expect(serialized(data)).not.toContain('secret note');
  });

  it('returns 404 for hidden or missing establishments', async () => {
    expect((await call('GET', `/directory/establishments/${closedId}`)).status).toBe(404);
    expect((await call('GET', '/directory/establishments/EST-NOPE')).status).toBe(404);
  });
});

describe('town names and doctor breadcrumbs', () => {
  it('gives every known town a Bengali name', () => {
    for (const town of KNOWN_TOWNS) expect(town.nameBn).toMatch(/[\u0980-\u09FF]/);
  });

  it('adds nameBn to /locations/towns', async () => {
    const res = await call('GET', '/locations/towns');
    const ghatal = res.body.data.find((t: { id: string }) => t.id === 'ghatal');
    expect(ghatal.nameBn).toBe('ঘাটাল');
    expect(res.body.defaultLocation.nameBn).toBe('মেদিনীপুর');
  });

  it('adds town ids to a doctor’s public establishments without private fields', async () => {
    const res = await call('GET', '/doctors/DOC-WB-01');
    const establishments = res.body.data.affiliatedEstablishments;
    expect(establishments.map((e: { id: string }) => e.id)).not.toContain(closedId);
    expect(establishments.find((e: { id: string }) => e.id === 'EST-KHP-01').townId).toBe('khirpai');
    expect(findPrivateField(establishments)).toBeUndefined();
  });
});
