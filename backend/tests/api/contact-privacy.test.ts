import { describe, it, expect } from 'vitest';
import { call, patientAuth, staffAuth } from '../helpers.js';

const hasContact = (d: Record<string, unknown>) => 'primaryPhone' in d || 'email' in d;

describe('doctor contact privacy', () => {
  it('hides personal phone and email from the public doctor list and detail', async () => {
    const list = await call('GET', '/doctors?limit=50');
    expect(list.status).toBe(200);
    expect(list.body.data.length).toBeGreaterThan(0);
    expect(list.body.data.some(hasContact)).toBe(false);

    const detail = await call('GET', '/doctors/DOC-WB-01');
    expect(hasContact(detail.body.data)).toBe(false);
    expect(detail.body.data.affiliatedEstablishments.length).toBeGreaterThan(0);
  });

  it('hides it from patients, search results and establishment pages', async () => {
    const asPatient = await call('GET', '/doctors/DOC-WB-01', { headers: patientAuth() });
    expect(hasContact(asPatient.body.data)).toBe(false);

    const search = await call('GET', '/search?latitude=22.42&longitude=87.32&radiusKm=100&limit=50');
    expect(search.body.data.length).toBeGreaterThan(0);
    expect(search.body.data.some(hasContact)).toBe(false);

    const est = search.body.data[0].primaryEstablishment.id;
    const page = await call('GET', `/establishments/${est}`);
    expect(page.body.data.doctors.some(hasContact)).toBe(false);
  });

  it('keeps it for platform staff', async () => {
    const detail = await call('GET', '/doctors/DOC-WB-01', { headers: staffAuth() });
    expect('primaryPhone' in detail.body.data).toBe(true);
  });
});
