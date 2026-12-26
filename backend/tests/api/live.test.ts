import { describe, it, expect, beforeAll } from 'vitest';
import { adminAuth, call, patientAuth, staffAuth } from '../helpers.js';
import { addDays, istNow } from '../../src/lib/time.js';

const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
const today = istNow();
const otherDay = today.dayOfWeek === 'Monday' ? 'Tuesday' : 'Monday';

let estId = '';
let doctorId = '';
let idleDoctorId = '';
let ownerToken = '';

const patch = (body: Record<string, unknown>, headers: Record<string, string>, doctor = doctorId) =>
  call('PATCH', `/live/${doctor}/${estId}`, { headers, body });

describe('live status', () => {
  beforeAll(async () => {
    const est = await call('POST', '/establishments', {
      headers: staffAuth(),
      body: { name: 'Live Test Clinic', address: 'Station Road, Ghatal', district: 'Paschim Medinipur', pinCode: '721212', latitude: 22.66, longitude: 87.72, phone: '03225000000' }
    });
    estId = est.body.data.id;

    const doctor = await call('POST', '/doctors', {
      headers: staffAuth(),
      body: {
        fullName: 'Dr. Live Today',
        specialty: 'ENT',
        primaryPhone: '9000000011',
        sittings: [{ establishmentId: estId, sessions: [{ dayOfWeek: today.dayOfWeek, startTime: '00:00', endTime: '23:55' }] }]
      }
    });
    doctorId = doctor.body.data.id;

    const idle = await call('POST', '/doctors', {
      headers: staffAuth(),
      body: { fullName: 'Dr. Not Today', specialty: 'ENT', sittings: [{ establishmentId: estId, sessions: [{ dayOfWeek: otherDay, startTime: '10:00', endTime: '11:00' }] }] }
    });
    idleDoctorId = idle.body.data.id;

    const invite = await call('POST', `/establishments/${estId}/invitations`, { headers: adminAuth(), body: { role: 'Owner', name: 'Live Owner', phone: '9876511111' } });
    const activated = await call('POST', '/auth/activate', {
      body: { code: invite.body.data.code, name: 'Live Owner', email: 'live-owner@example.com', phone: '9876511111', password: 'live-owner-pass' }
    });
    ownerToken = activated.body.data.token;
  });

  it('starts every clinic on the free plan and reports it to the partner', async () => {
    const me = await call('GET', '/auth/partner', { headers: bearer(ownerToken) });
    const place = me.body.data.establishments.find((e: { id: string }) => e.id === estId);
    expect(place.activePlan).toBe('Free');
    expect(place.features).toEqual([]);
  });

  it('asks free clinics to upgrade', async () => {
    const res = await patch({ status: 'arrived' }, bearer(ownerToken));
    expect(res.status).toBe(402);
    expect(res.body.error.code).toBe('PLAN_REQUIRED');
  });

  it('only lets the platform change plans', async () => {
    expect((await call('PUT', `/establishments/${estId}`, { headers: bearer(ownerToken), body: { plan: 'Partner' } })).status).toBe(200);
    const me = await call('GET', '/auth/partner', { headers: bearer(ownerToken) });
    expect(me.body.data.establishments.find((e: { id: string }) => e.id === estId).activePlan).toBe('Free');

    const upgraded = await call('PUT', `/establishments/${estId}`, { headers: adminAuth(), body: { plan: 'Partner', planExpiresAt: addDays(today.date, 30) } });
    expect(upgraded.status).toBe(200);
    expect(upgraded.body.data.plan).toBe('Partner');
  });

  it('lets a partner-plan owner post status, tokens and delays', async () => {
    const late = await patch({ status: 'late' }, bearer(ownerToken));
    expect(late.status).toBe(400);

    const lateOk = await patch({ status: 'late', expectedAt: '18:30', note: 'Stuck at hospital' }, bearer(ownerToken));
    expect(lateOk.status).toBe(200);
    expect(lateOk.body.data.expectedAt).toBe('18:30');

    const arrived = await patch({ status: 'arrived', currentToken: 4 }, bearer(ownerToken));
    expect(arrived.body.data.status).toBe('arrived');
    expect(arrived.body.data.expectedAt).toBeNull();
    expect(arrived.body.data.note).toBe('');

    const noted = await patch({ note: 'Tokens from 5 PM' }, bearer(ownerToken));
    expect(noted.body.data.note).toBe('Tokens from 5 PM');
    expect(noted.body.data.status).toBe('arrived');

    const next = await patch({ advanceToken: true }, bearer(ownerToken));
    expect(next.body.data.currentToken).toBe(5);

    const full = await patch({ tokensFull: true }, bearer(ownerToken));
    expect(full.body.data.tokensFull).toBe(true);
    expect(full.body.data.currentToken).toBe(5);
  });

  it('refuses updates for a doctor with no session today', async () => {
    expect((await patch({ status: 'arrived' }, bearer(ownerToken), idleDoctorId)).status).toBe(400);
  });

  it('shows the live status to patients without staff details', async () => {
    const live = await call('GET', `/live?establishmentId=${estId}`);
    expect(live.body.data).toHaveLength(1);
    expect(live.body.data[0]).toMatchObject({ doctorId, status: 'arrived', currentToken: 5, tokensFull: true });
    expect(live.body.data[0].updatedBy).toBeUndefined();

    const detail = await call('GET', `/doctors/${doctorId}`, { headers: patientAuth() });
    expect(detail.body.data.live[0].currentToken).toBe(5);

    const search = await call('GET', '/search?latitude=22.66&longitude=87.72&radiusKm=5&q=Live%20Today');
    expect(search.body.data[0].live[0].status).toBe('arrived');

    const managed = await call('GET', `/live?establishmentId=${estId}`, { headers: bearer(ownerToken) });
    expect(managed.body.data[0].updatedBy).toBe('Live Owner');
  });

  it('includes today’s live status in the admin snapshot', async () => {
    const snap = await call('GET', '/admin/snapshot', { headers: staffAuth() });
    expect(snap.body.data.live.some((u: { doctorId: string }) => u.doctorId === doctorId)).toBe(true);
    expect(snap.body.data.establishments.find((e: { id: string }) => e.id === estId).activePlan).toBe('Partner');
  });

  it('blocks outsiders and expired plans, and lets the owner clear status', async () => {
    expect((await call('PATCH', `/live/${doctorId}/EST-KHP-01`, { headers: bearer(ownerToken), body: { status: 'arrived' } })).status).toBe(403);
    expect((await patch({ status: 'left' }, patientAuth())).status).toBe(403);

    await call('PUT', `/establishments/${estId}`, { headers: adminAuth(), body: { planExpiresAt: addDays(today.date, -1) } });
    expect((await patch({ status: 'left' }, bearer(ownerToken))).status).toBe(402);
    expect((await patch({ status: 'left' }, staffAuth())).status).toBe(200);

    expect((await call('DELETE', `/live/${doctorId}/${estId}`, { headers: bearer(ownerToken) })).status).toBe(200);
    expect((await call('GET', `/live?establishmentId=${estId}`)).body.data).toHaveLength(0);
  });
});
