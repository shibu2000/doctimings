import { describe, it, expect, beforeAll } from 'vitest';
import { call, staffAuth } from '../helpers.js';
import { getDb } from '../../src/db/index.js';
import * as schema from '../../src/db/schema.js';
import { addDays, istNow, nextDateFor } from '../../src/lib/time.js';

const nextMonday = nextDateFor('Monday', addDays(istNow().date, 1));
let hiddenId = '';
let hiddenScheduleId = '';
let closedId = '';

beforeAll(async () => {
  const hidden = await call('POST', '/doctors', {
    headers: staffAuth(),
    body: {
      fullName: 'Dr. Hidden Visibility',
      specialty: 'ENT',
      primaryPhone: '9000000099',
      verificationStatus: 'Needs Review',
      sittings: [{ establishmentId: 'EST-KHP-01', sessions: [{ dayOfWeek: 'Monday', startTime: '06:00', endTime: '07:00' }] }]
    }
  });
  hiddenId = hidden.body.data.id;
  const sessions = await call('GET', `/schedules?doctorId=${hiddenId}`, { headers: staffAuth() });
  hiddenScheduleId = sessions.body.data[0].id;

  const closed = await call('POST', '/establishments', {
    headers: staffAuth(),
    body: { name: 'Closed Chamber', address: 'Old Road, Ghatal', district: 'Paschim Medinipur', pinCode: '721212', latitude: 22.66, longitude: 87.72, isActive: false }
  });
  closedId = closed.body.data.id;
  await call('PUT', `/doctors/DOC-WB-01/sittings/${closedId}`, {
    headers: staffAuth(),
    body: { sessions: [{ dayOfWeek: 'Tuesday', startTime: '10:00', endTime: '11:00' }] }
  });

  await call('POST', '/schedules/overrides', {
    headers: staffAuth(),
    body: { doctorId: hiddenId, establishmentId: 'EST-KHP-01', date: nextMonday, overrideType: 'unavailable', publicReason: 'Away', internalNote: 'secret' }
  });
  await call('POST', '/schedules/overrides', {
    headers: staffAuth(),
    body: { doctorId: 'DOC-WB-01', establishmentId: 'EST-KHP-01', date: nextMonday, overrideType: 'unavailable', publicReason: 'Away', internalNote: 'secret' }
  });
});

describe('public visibility of timings', () => {
  it('hides sessions of unreviewed doctors and closed establishments from the public list', async () => {
    expect((await call('GET', `/schedules?doctorId=${hiddenId}`)).body.data).toHaveLength(0);
    expect((await call('GET', `/schedules?doctorId=${hiddenId}`, { headers: staffAuth() })).body.data).toHaveLength(1);
    expect((await call('GET', `/schedules?establishmentId=${closedId}`)).body.data).toHaveLength(0);
    expect((await call('GET', `/schedules?establishmentId=${closedId}`, { headers: staffAuth() })).body.data).toHaveLength(1);
    expect((await call('GET', '/schedules?doctorId=DOC-WB-01&establishmentId=EST-KHP-01')).body.data.length).toBeGreaterThan(0);
  });

  it('returns a single session only when visible, with public-safe fields for patients', async () => {
    expect((await call('GET', `/schedules/${hiddenScheduleId}`)).status).toBe(404);
    const managed = await call('GET', `/schedules/${hiddenScheduleId}`, { headers: staffAuth() });
    expect(managed.status).toBe(200);
    expect(managed.body.data.doctor.primaryPhone).toBe('9000000099');

    const publicId = (await call('GET', '/schedules?doctorId=DOC-WB-01&establishmentId=EST-KHP-01')).body.data[0].id;
    const res = await call('GET', `/schedules/${publicId}`);
    expect(res.status).toBe(200);
    expect(res.body.data.doctor.fullName).toBeTruthy();
    expect(res.body.data.doctor).not.toHaveProperty('primaryPhone');
    expect(res.body.data.doctor).not.toHaveProperty('email');
    expect(res.body.data.establishment.name).toBeTruthy();
    expect(res.body.data.establishment).not.toHaveProperty('licenseNumber');
    expect(res.body.data.establishment).not.toHaveProperty('proprietorName');
  });

  it('filters schedule changes by visibility and never exposes internal notes', async () => {
    const hiddenPublic = await call('GET', `/schedules/overrides?doctorId=${hiddenId}`);
    expect(hiddenPublic.body.data).toHaveLength(0);
    const hiddenStaff = await call('GET', `/schedules/overrides?doctorId=${hiddenId}`, { headers: staffAuth() });
    expect(hiddenStaff.body.data).toHaveLength(1);
    const visible = await call('GET', '/schedules/overrides?doctorId=DOC-WB-01');
    expect(visible.body.data.length).toBeGreaterThan(0);
    for (const o of [...hiddenStaff.body.data, ...visible.body.data]) expect(o).not.toHaveProperty('internalNote');
  });

  it('leaves hidden doctors out of an establishment’s schedules', async () => {
    const publicView = await call('GET', '/establishments/EST-KHP-01');
    expect(publicView.body.data.schedules.some((s: { doctorId: string }) => s.doctorId === hiddenId)).toBe(false);
    const staffView = await call('GET', '/establishments/EST-KHP-01', { headers: staffAuth() });
    expect(staffView.body.data.schedules.some((s: { doctorId: string }) => s.doctorId === hiddenId)).toBe(true);
  });

  it('keeps closed establishments out of patient search results', async () => {
    const res = await call('GET', '/search?q=Niranjan&dayOfWeek=Tuesday');
    const doctor = res.body.data.find((d: { id: string }) => d.id === 'DOC-WB-01');
    expect(doctor.schedules.some((s: { establishmentId: string }) => s.establishmentId === closedId)).toBe(false);
    expect(doctor.todayAvailability.shifts).toHaveLength(0);
  });

  it('hides rooms of closed establishments from the public', async () => {
    expect((await call('GET', `/establishments/${closedId}/locations`)).status).toBe(404);
    expect((await call('GET', `/establishments/${closedId}/locations`, { headers: staffAuth() })).status).toBe(200);
    expect((await call('GET', '/establishments/EST-KHP-01/locations')).body.data).toHaveLength(2);
  });

  it('shows only published health articles', async () => {
    const db = getDb();
    await db.insert(schema.healthTopics).values({ id: 'TOP-TEST', name: 'Fever', slug: 'fever', category: 'General' });
    await db.insert(schema.healthArticles).values([
      { id: 'ART-PUB', topicId: 'TOP-TEST', title: 'Live', slug: 'live', summary: 's', content: 'c', status: 'Published' },
      { id: 'ART-DRAFT', topicId: 'TOP-TEST', title: 'Draft', slug: 'draft', summary: 's', content: 'c', status: 'Draft' }
    ]);
    const list = await call('GET', '/health/articles');
    expect(list.body.data.map((a: { id: string }) => a.id)).toEqual(['ART-PUB']);
    expect((await call('GET', '/health/articles/live')).status).toBe(200);
    expect((await call('GET', '/health/articles/draft')).status).toBe(404);
  });
});
