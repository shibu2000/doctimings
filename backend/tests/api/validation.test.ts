import { describe, it, expect } from 'vitest';
import { adminAuth, call, staffAuth } from '../helpers.js';
import { addDays, istNow, nextDateFor } from '../../src/lib/time.js';

const today = istNow().date;
const nextMonday = nextDateFor('Monday', addDays(today, 1));
const nextTuesday = nextDateFor('Tuesday', addDays(today, 1));
const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
const override = (body: Record<string, unknown>) =>
  call('POST', '/schedules/overrides', {
    headers: staffAuth(),
    body: { doctorId: 'DOC-WB-01', establishmentId: 'EST-KHP-01', publicReason: 'Timing change', ...body }
  });

describe('doctor specialties', () => {
  it('accepts the diabetology specialties used by listed doctors', async () => {
    for (const id of ['DOC-KGP-01', 'DOC-MED-03']) {
      const doctor = (await call('GET', `/doctors/${id}`)).body.data;
      const res = await call('PUT', `/doctors/${id}`, { headers: staffAuth(), body: { specialty: doctor.specialty } });
      expect(res.status).toBe(200);
    }
    expect((await call('PUT', '/doctors/DOC-KGP-01', { headers: staffAuth(), body: { specialty: 'Diabetology' } })).status).toBe(200);
    const alias = await call('PUT', '/doctors/DOC-KGP-01', { headers: staffAuth(), body: { specialty: 'Gynecology & Obs' } });
    expect(alias.body.data.specialty).toBe('Gynecology & Obstetrics');
    expect((await call('PUT', '/doctors/DOC-KGP-01', { headers: staffAuth(), body: { specialty: 'Astrology' } })).status).toBe(400);
  });
});

describe('schedule changes', () => {
  it('requires a valid time window for changed hours', async () => {
    expect((await override({ date: nextMonday, overrideType: 'changed' })).status).toBe(400);
    expect((await override({ date: nextMonday, overrideType: 'changed', newStartTime: '12:00', newEndTime: '11:00' })).status).toBe(400);
    expect((await override({ date: nextMonday, overrideType: 'changed', newStartTime: '10:00', newEndTime: '12:00' })).status).toBe(201);
  });

  it('rejects dates before today', async () => {
    const res = await override({ date: addDays(today, -1), overrideType: 'unavailable' });
    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe('Date cannot be in the past');
  });

  it('only changes hours on a day the doctor normally sits there', async () => {
    const res = await override({ date: nextTuesday, overrideType: 'changed', newStartTime: '10:00', newEndTime: '12:00' });
    expect(res.status).toBe(400);
    expect((await override({ date: nextTuesday, overrideType: 'additional', newStartTime: '10:00', newEndTime: '12:00' })).status).toBe(201);
  });
});

describe('single session edits', () => {
  it('rejects a new session that overlaps the doctor’s other sessions there that day', async () => {
    const clash = await call('POST', '/schedules', {
      headers: staffAuth(),
      body: { doctorId: 'DOC-WB-01', establishmentId: 'EST-KHP-01', dayOfWeek: 'Monday', startTime: '12:00', endTime: '14:00' }
    });
    expect(clash.status).toBe(400);
    const ok = await call('POST', '/schedules', {
      headers: staffAuth(),
      body: { doctorId: 'DOC-WB-01', establishmentId: 'EST-KHP-01', dayOfWeek: 'Monday', startTime: '13:00', endTime: '14:00' }
    });
    expect(ok.status).toBe(201);

    const moved = await call('PUT', `/schedules/${ok.body.data.id}`, { headers: staffAuth(), body: { startTime: '12:30' } });
    expect(moved.status).toBe(400);
    expect((await call('PUT', `/schedules/${ok.body.data.id}`, { headers: staffAuth(), body: { endTime: '15:00' } })).status).toBe(200);
    expect((await call('PUT', `/schedules/${ok.body.data.id}`, { headers: staffAuth(), body: { dayOfWeek: 'Wednesday', startTime: '12:30' } })).status).toBe(400);
    expect((await call('PUT', `/schedules/${ok.body.data.id}`, { headers: staffAuth(), body: { dayOfWeek: 'Thursday' } })).status).toBe(200);
  });
});

describe('pagination limits', () => {
  it('clamps page and limit on reports and the activity log', async () => {
    for (const path of ['/reports', '/audit']) {
      const low = await call('GET', `${path}?page=0&limit=0`, { headers: adminAuth() });
      expect(low.body.pagination).toMatchObject({ page: 1, limit: 20 });
      const negative = await call('GET', `${path}?page=-4&limit=-1`, { headers: adminAuth() });
      expect(negative.body.pagination).toMatchObject({ page: 1, limit: 20 });
      const high = await call('GET', `${path}?page=2&limit=5000`, { headers: adminAuth() });
      expect(high.body.pagination).toMatchObject({ page: 2, limit: 200 });
    }
  });
});

describe('establishment defaults', () => {
  it('defaults a new establishment to a doctor chamber', async () => {
    const res = await call('POST', '/establishments', {
      headers: staffAuth(),
      body: { name: 'Default Type Chamber', address: 'Main Road', district: 'Paschim Medinipur', pinCode: '721212', latitude: 22.6, longitude: 87.7 }
    });
    expect(res.body.data.type).toBe('Doctor Chamber');
  });

  it('still records a check when details are confirmed unchanged', async () => {
    const before = (await call('GET', '/establishments/EST-KHP-01')).body.data.updatedAt;
    const doctorBefore = (await call('GET', '/doctors/DOC-WB-02')).body.data.updatedAt;
    await new Promise(r => setTimeout(r, 20));
    const est = await call('PUT', '/establishments/EST-KHP-01', { headers: staffAuth(), body: {} });
    const doc = await call('PUT', '/doctors/DOC-WB-02', { headers: staffAuth(), body: {} });
    expect(new Date(est.body.data.updatedAt).getTime()).toBeGreaterThan(new Date(before).getTime());
    expect(new Date(doc.body.data.updatedAt).getTime()).toBeGreaterThan(new Date(doctorBefore).getTime());
  });
});

describe('team member edits', () => {
  it('keeps people signed in for a name change but not for a role change', async () => {
    const created = await call('POST', '/auth/users', {
      headers: adminAuth(),
      body: { name: 'Desk Person', email: 'desk@example.com', phone: '9000000011', password: 'deskpass1', role: 'Staff' }
    });
    const id = created.body.data.id;
    const token = (await call('POST', '/auth/login', { body: { email: 'desk@example.com', password: 'deskpass1' } })).body.data.token;
    await new Promise(r => setTimeout(r, 2100));

    await call('PATCH', `/auth/users/${id}`, { headers: adminAuth(), body: { name: 'Desk Person Renamed', role: 'Staff' } });
    const me = await call('GET', '/auth/me', { headers: bearer(token) });
    expect(me.status).toBe(200);
    expect(me.body.data.name).toBe('Desk Person Renamed');

    await call('PATCH', `/auth/users/${id}`, { headers: adminAuth(), body: { role: 'Verifier' } });
    expect((await call('GET', '/auth/me', { headers: bearer(token) })).status).toBe(401);
  });
});
