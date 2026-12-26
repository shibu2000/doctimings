import { and, between, desc, eq, sql, type SQL } from 'drizzle-orm';
import { getDb } from '../db/index.js';
import * as schema from '../db/schema.js';
import { newId } from './http.js';
import { addDays, datesBetween, istNow } from './time.js';
import type { StatEventInput } from '../validators/statsValidator.js';

const stats = schema.listingStats;

export const METRICS = ['views', 'calls', 'directions', 'shares'] as const;

export type Metric = (typeof METRICS)[number];

export type Totals = Record<Metric, number>;

const EVENT_METRIC: Record<StatEventInput['type'], Metric> = {
  view: 'views',
  call: 'calls',
  directions: 'directions',
  share: 'shares'
};

export const emptyTotals = (): Totals => ({ views: 0, calls: 0, directions: 0, shares: 0 });

const sums = () => ({
  views: sql<number>`coalesce(sum(${stats.views}), 0)`.mapWith(Number),
  calls: sql<number>`coalesce(sum(${stats.calls}), 0)`.mapWith(Number),
  directions: sql<number>`coalesce(sum(${stats.directions}), 0)`.mapWith(Number),
  shares: sql<number>`coalesce(sum(${stats.shares}), 0)`.mapWith(Number)
});

export const incrementStat = async (type: StatEventInput['type'], establishmentId: string, doctorId = '', date = istNow().date) => {
  const metric = EVENT_METRIC[type];
  await getDb()
    .insert(stats)
    .values({ id: newId('STA'), establishmentId, doctorId, date, [metric]: 1 })
    .onConflictDoUpdate({
      target: [stats.establishmentId, stats.doctorId, stats.date],
      set: { [metric]: sql`${stats[metric]} + 1` }
    });
};

export interface StatsWindow {
  days: number;
  from: string;
  to: string;
  previousFrom: string;
  previousTo: string;
}

export const statsWindow = (days: number, today = istNow().date): StatsWindow => {
  const from = addDays(today, 1 - days);
  return { days, from, to: today, previousFrom: addDays(from, -days), previousTo: addDays(from, -1) };
};

const scoped = (from: string, to: string, establishmentId?: string): SQL | undefined =>
  and(between(stats.date, from, to), establishmentId ? eq(stats.establishmentId, establishmentId) : undefined);

export const totalsBetween = async (from: string, to: string, establishmentId?: string): Promise<Totals> => {
  const [row] = await getDb().select(sums()).from(stats).where(scoped(from, to, establishmentId));
  return row ?? emptyTotals();
};

export const dailyBetween = async (from: string, to: string, establishmentId?: string) => {
  const rows = await getDb()
    .select({ date: stats.date, ...sums() })
    .from(stats)
    .where(scoped(from, to, establishmentId))
    .groupBy(stats.date);
  const byDate = new Map(rows.map(({ date, ...totals }) => [date, totals]));
  return datesBetween(from, to).map(date => ({ date, ...(byDate.get(date) ?? emptyTotals()) }));
};

export const doctorTotalsBetween = async (from: string, to: string, establishmentId: string) =>
  getDb()
    .select({ doctorId: stats.doctorId, ...sums() })
    .from(stats)
    .where(and(scoped(from, to, establishmentId), sql`${stats.doctorId} <> ''`))
    .groupBy(stats.doctorId);

export const topEstablishmentsBetween = async (from: string, to: string, limit = 10) => {
  const totals = sums();
  return getDb()
    .select({ establishmentId: stats.establishmentId, name: schema.establishments.name, ...totals })
    .from(stats)
    .innerJoin(schema.establishments, eq(schema.establishments.id, stats.establishmentId))
    .where(scoped(from, to))
    .groupBy(stats.establishmentId, schema.establishments.name)
    .orderBy(desc(totals.views), schema.establishments.name)
    .limit(limit);
};
