import { describe, it, expect } from 'vitest';
import { call } from '../helpers.js';
import { PLANS } from '../../src/lib/plans.js';
import { SPECIALTIES } from '../../src/validators/doctorValidator.js';
import { ESTABLISHMENT_TYPES } from '../../src/validators/establishmentValidator.js';

describe('meta', () => {
  it('publishes the dropdown lists without auth', async () => {
    const res = await call('GET', '/meta');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toEqual({
      specialties: [...SPECIALTIES],
      establishmentTypes: [...ESTABLISHMENT_TYPES],
      plans: [...PLANS]
    });
    expect(res.body.data.plans).toEqual(['Free', 'Partner']);
    expect(res.body.data.establishmentTypes).toContain('Doctor Chamber');
  });
});
