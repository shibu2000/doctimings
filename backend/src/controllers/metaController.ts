import type { Context } from 'hono';
import { PLANS } from '../lib/plans.js';
import { SPECIALTIES } from '../validators/doctorValidator.js';
import { ESTABLISHMENT_TYPES } from '../validators/establishmentValidator.js';

export const metaController = {
  getMeta: (c: Context) =>
    c.json({
      success: true,
      data: { specialties: [...SPECIALTIES], establishmentTypes: [...ESTABLISHMENT_TYPES], plans: [...PLANS] }
    })
};
