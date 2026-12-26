import { describe, it, expect, beforeAll } from 'vitest';
import { app } from '../../src/index.js';
import { getDb } from '../../src/db/index.js';
import * as schema from '../../src/db/schema.js';
import { adminAuth, call, patientAuth, staffAuth } from '../helpers.js';
import { addDays, istNow } from '../../src/lib/time.js';

const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
const today = istNow().date;

let estId = '';
let otherEstId = '';
let hiddenEstId = '';
let doctorId = '';
let quietDoctorId = '';
let hiddenDoctorId = '';
let ownerToken = '';
let otherOwnerToken = '';

const clinic = async (name: string, isActive = true) => {
  const res = await call('POST', '/establishments', {
    headers: staffAuth(),
    body: { name, address: 'Main Road, Kharagpur', district: 'Paschim Medinipur', pinCode: '721301', latitude: 22.34, longitude: 87.32, phone: '03222000000', isActive }
  });
  return res.body.data.id as string;
};

const doctor = async (fullName: string, establishmentId: string, extra: Record<string, unknown> = {}) => {
  const res = await call('POST', '/doctors', {
    headers: staffAuth(),
    body: { fullName, specialty: 'ENT', sittings: [{ establishmentId, sessions: [{ dayOfWeek: 'Monday', startTime: '10:00', endTime: '12:00' }] }], ...extra }
  });
  return res.body.data.id as string;
};

const owner = async (establishmentId: string, email: string, phone: string) => {
  const invite = await call('POST', `/establishments/${establishmentId}/invitations`, { headers: adminAuth(), body: { role: 'Owner', name: 'Stats Owner', phone } });
  const activated = await call('POST', '/auth/activate', {
    body: { code: invite.body.data.code, name: 'Stats Owner', email, phone, password: 'stats-owner-pass' }
  });
  return activated.body.data.token as string;
};

const event = (body: Record<string, unknown>) => call('POST', '/events', { body });

const stats = (id: string, headers: Record<string, string>, days?: number) =>
  call('GET', `/establishments/${id}/stats${days ? `?days=${days}` : ''}`, { headers });

describe('listing stats', () => {
  beforeAll(async () => {
    estId = await clinic('Stats Test Clinic');
    otherEstId = await clinic('Other Stats Clinic');
    hiddenEstId = await clinic('Closed Stats Clinic', false);
    doctorId = await doctor('Dr. Stats Popular', estId);
    quietDoctorId = await doctor('Dr. Stats Quiet', estId);
    hiddenDoctorId = await doctor('Dr. Stats Hidden', estId, { verificationStatus: 'Needs Review' });
    ownerToken = await owner(estId, 'stats-owner@example.com', '9876522222');
    otherOwnerToken = await owner(otherEstId, 'stats-other@example.com', '9876533333');
  });

  it('accepts events without any auth and exposes the rate limit', async () => {
    const res = await app.request('/api/v1/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'view', establishmentId: estId, doctorId })
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ success: true });
    expect(res.headers.get('X-RateLimit-Limit')).toBe('120');
  });

  it('counts each event type into today', async () => {
    await event({ type: 'view', establishmentId: estId, doctorId });
    await event({ type: 'call', establishmentId: estId, doctorId });
    await event({ type: 'directions', establishmentId: estId });
    await event({ type: 'share', establishmentId: estId, doctorId });
    await event({ type: 'view', establishmentId: estId, doctorId: quietDoctorId });

    const rows = await getDb().select().from(schema.listingStats);
    const doctorRow = rows.find(r => r.establishmentId === estId && r.doctorId === doctorId);
    const clinicRow = rows.find(r => r.establishmentId === estId && r.doctorId === '');
    expect(doctorRow).toMatchObject({ date: today, views: 2, calls: 1, directions: 0, shares: 1 });
    expect(clinicRow).toMatchObject({ date: today, views: 0, directions: 1 });
  });

  it('silently ignores events for targets that are not public', async () => {
    const ignored = [
      { type: 'view', establishmentId: hiddenEstId },
      { type: 'view', establishmentId: estId, doctorId: hiddenDoctorId },
      { type: 'call', establishmentId: otherEstId, doctorId },
      { type: 'view', establishmentId: 'EST-MISSING' },
      { type: 'view', establishmentId: estId, doctorId: 'DOC-MISSING' }
    ];
    for (const body of ignored) {
      const res = await event(body);
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ success: true });
    }
    const rows = await getDb().select().from(schema.listingStats);
    expect(rows.some(r => r.establishmentId === hiddenEstId || r.establishmentId === otherEstId || r.doctorId === hiddenDoctorId)).toBe(false);
  });

  it('rejects malformed events', async () => {
    expect((await event({ type: 'like', establishmentId: estId })).status).toBe(400);
    expect((await event({ type: 'view' })).status).toBe(400);
  });

  it('keeps stats private to the clinic and platform', async () => {
    expect((await stats(estId, bearer(otherOwnerToken))).status).toBe(403);
    expect((await stats(estId, patientAuth())).status).toBe(403);
    expect((await call('GET', `/establishments/${estId}/stats`)).status).toBe(401);
    expect((await stats('EST-MISSING', staffAuth())).status).toBe(404);
    expect((await stats(estId, staffAuth(), 14)).status).toBe(400);
  });

  it('gives free clinics a locked seven day teaser', async () => {
    const res = await stats(estId, bearer(ownerToken), 90);
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      days: 7,
      locked: true,
      totals: { views: 3, calls: 1, directions: 1, shares: 1 },
      previousTotals: null,
      daily: [],
      doctors: []
    });
  });

  it('unlocks full insights with the partner plan', async () => {
    await getDb()
      .insert(schema.listingStats)
      .values([
        { id: 'STA-TEST-PREV', establishmentId: estId, doctorId, date: addDays(today, -10), views: 5, calls: 2 },
        { id: 'STA-TEST-OLD', establishmentId: estId, doctorId: quietDoctorId, date: addDays(today, -40), views: 50 },
        { id: 'STA-TEST-WEEK', establishmentId: estId, doctorId: quietDoctorId, date: addDays(today, -3), views: 1 }
      ]);
    const upgraded = await call('PUT', `/establishments/${estId}`, { headers: adminAuth(), body: { plan: 'Partner', planExpiresAt: addDays(today, 30) } });
    expect(upgraded.body.data.features).toEqual(['live_status', 'analytics']);

    const week = await stats(estId, bearer(ownerToken));
    expect(week.status).toBe(200);
    const data = week.body.data;
    expect(data.days).toBe(7);
    expect(data.locked).toBe(false);
    expect(data.totals).toEqual({ views: 4, calls: 1, directions: 1, shares: 1 });
    expect(data.previousTotals).toEqual({ views: 5, calls: 2, directions: 0, shares: 0 });
    expect(data.daily).toHaveLength(7);
    expect(data.daily[0].date).toBe(addDays(today, -6));
    expect(data.daily[6]).toEqual({ date: today, views: 3, calls: 1, directions: 1, shares: 1 });
    expect(data.daily[3]).toEqual({ date: addDays(today, -3), views: 1, calls: 0, directions: 0, shares: 0 });
    expect(data.daily[1]).toEqual({ date: addDays(today, -5), views: 0, calls: 0, directions: 0, shares: 0 });
    expect(data.doctors.map((d: { doctorId: string }) => d.doctorId)).toEqual([doctorId, quietDoctorId, hiddenDoctorId]);
    expect(data.doctors[0]).toEqual({ doctorId, fullName: 'Dr. Stats Popular', views: 2, calls: 1, directions: 0, shares: 1 });
    expect(data.doctors[2]).toMatchObject({ views: 0, calls: 0 });

    const month = await stats(estId, bearer(ownerToken), 30);
    expect(month.body.data.days).toBe(30);
    expect(month.body.data.daily).toHaveLength(30);
    expect(month.body.data.totals.views).toBe(9);
    expect(month.body.data.previousTotals.views).toBe(50);
  });

  it('lets the platform see insights for free clinics', async () => {
    const res = await stats(otherEstId, staffAuth(), 30);
    expect(res.status).toBe(200);
    expect(res.body.data.locked).toBe(false);
    expect(res.body.data.daily).toHaveLength(30);
  });

  it('reports platform-wide stats to staff only', async () => {
    expect((await call('GET', '/admin/stats', { headers: patientAuth() })).status).toBe(403);
    expect((await call('GET', '/admin/stats', { headers: bearer(ownerToken) })).status).toBe(403);

    const db = getDb();
    const [doctors, establishments] = await Promise.all([db.select().from(schema.doctors), db.select().from(schema.establishments)]);
    const res = await call('GET', '/admin/stats?days=30', { headers: staffAuth() });
    expect(res.status).toBe(200);
    const data = res.body.data;
    expect(data.days).toBe(30);
    expect(data.daily).toHaveLength(30);
    expect(data.totals.views).toBe(9);
    expect(data.previousTotals.views).toBe(50);
    expect(data.topEstablishments[0]).toEqual({ establishmentId: estId, name: 'Stats Test Clinic', views: 9, calls: 3, directions: 1, shares: 1 });
    expect(data.counts).toEqual({
      doctorsListed: doctors.filter(d => d.isActive && d.verificationStatus !== 'Needs Review').length,
      establishmentsActive: establishments.filter(e => e.isActive).length,
      partnerPlansActive: establishments.filter(e => e.plan === 'Partner' && (!e.planExpiresAt || e.planExpiresAt >= today)).length,
      liveUpdatesToday: 0
    });
    expect(data.counts.partnerPlansActive).toBeGreaterThanOrEqual(1);
  });

  it('does not count events from people who run the listing', async () => {
    const views = async () =>
      (await getDb().select().from(schema.listingStats)).filter(r => r.establishmentId === estId && r.doctorId === doctorId && r.date === today)[0].views;
    const before = await views();
    const body = { type: 'view', establishmentId: estId, doctorId };
    await call('POST', '/events', { headers: bearer(ownerToken), body });
    await call('POST', '/events', { headers: staffAuth(), body });
    expect(await views()).toBe(before);
    await call('POST', '/events', { headers: bearer(otherOwnerToken), body });
    await call('POST', '/events', { headers: patientAuth(), body });
    expect(await views()).toBe(before + 2);
  });
});
