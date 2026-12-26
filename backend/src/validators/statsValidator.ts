import { z } from 'zod';

export const STAT_EVENTS = ['view', 'call', 'directions', 'share'] as const;

export const STAT_WINDOWS = ['7', '30', '90'] as const;

const entityId = z.string().trim().min(1).max(50);

export const statEventSchema = z.object({
  type: z.enum(STAT_EVENTS),
  establishmentId: entityId,
  doctorId: entityId.optional()
});

export const statsQuerySchema = z.object({
  days: z
    .enum(STAT_WINDOWS, { errorMap: () => ({ message: 'days must be 7, 30 or 90' }) })
    .default('7')
    .transform(Number)
});

export type StatEventInput = z.infer<typeof statEventSchema>;
export type StatsQueryParams = z.infer<typeof statsQuerySchema>;
