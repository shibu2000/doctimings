import { eq } from 'drizzle-orm';
import { getDb } from '../db/index.js';
import * as schema from '../db/schema.js';
import { istNow } from './time.js';

export type LiveUpdate = typeof schema.liveUpdates.$inferSelect;

export const publicLive = ({ id: _id, updatedBy: _by, date: _date, ...live }: LiveUpdate) => live;

export const liveToday = async (today = istNow().date) =>
  getDb().select().from(schema.liveUpdates).where(eq(schema.liveUpdates.date, today));

export const liveIndex = (updates: LiveUpdate[]) => {
  const byDoctor = new Map<string, LiveUpdate[]>();
  for (const update of updates) byDoctor.set(update.doctorId, [...(byDoctor.get(update.doctorId) ?? []), update]);
  return byDoctor;
};
