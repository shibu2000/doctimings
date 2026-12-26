import { z } from 'zod';
import { timeString } from './scheduleValidator.js';

export const LIVE_STATUSES = ['late', 'arrived', 'left'] as const;

export const updateLiveSchema = z
  .object({
    status: z.enum(LIVE_STATUSES).optional(),
    expectedAt: timeString.nullable().optional(),
    currentToken: z.number().int().min(0).max(999).nullable().optional(),
    advanceToken: z.boolean().optional(),
    tokensFull: z.boolean().optional(),
    note: z.string().trim().max(140).optional()
  })
  .refine(v => Object.values(v).some(value => value !== undefined), { message: 'Nothing to update' })
  .refine(v => v.status !== 'late' || v.expectedAt, { message: 'Add the expected arrival time', path: ['expectedAt'] })
  .refine(v => !(v.advanceToken && v.currentToken !== undefined), { message: 'Send either currentToken or advanceToken', path: ['advanceToken'] });

export const liveQuerySchema = z.object({
  doctorId: z.string().optional(),
  establishmentId: z.string().optional()
});

export type UpdateLiveInput = z.infer<typeof updateLiveSchema>;
export type LiveQueryParams = z.infer<typeof liveQuerySchema>;
