import type { Context } from 'hono';
import { and, count, eq, gte, inArray, isNull, ne, or, sql } from 'drizzle-orm';
import { getDb } from '../db/index.js';
import * as schema from '../db/schema.js';
import { fail, notFound, validBody, validQuery } from '../lib/http.js';
import { accessIfSignedIn, canManageEstablishment, getAccess, isPubliclyListed } from '../lib/access.js';
import { hasFeature } from '../lib/plans.js';
import { dailyBetween, doctorTotalsBetween, emptyTotals, incrementStat, statsWindow, topEstablishmentsBetween, totalsBetween } from '../lib/stats.js';
import { istNow } from '../lib/time.js';
import type { StatEventInput, StatsQueryParams } from '../validators/statsValidator.js';

const isVisibleTarget = async ({ establishmentId, doctorId }: StatEventInput) => {
  const db = getDb();
  const [[establishment], [doctor]] = await Promise.all([
    db.select({ isActive: schema.establishments.isActive }).from(schema.establishments).where(eq(schema.establishments.id, establishmentId)),
    doctorId ? db.select().from(schema.doctors).where(eq(schema.doctors.id, doctorId)) : Promise.resolve([])
  ]);
  if (!establishment?.isActive) return false;
  if (!doctorId) return true;
  return Boolean(doctor && isPubliclyListed(doctor) && doctor.affiliatedEstablishmentIds.includes(establishmentId));
};

const isInsiderEvent = async (c: Context, { establishmentId, doctorId }: StatEventInput) => {
  const access = await accessIfSignedIn(c);
  return Boolean(access && (canManageEstablishment(access, establishmentId) || (doctorId && access.doctorId === doctorId)));
};

const affiliatedTo = (establishmentId: string) =>
  sql`${schema.doctors.affiliatedEstablishmentIds} @> ${JSON.stringify([establishmentId])}::jsonb`;

export const statsController = {
  recordEvent: async (c: Context) => {
    const event = validBody<StatEventInput>(c);
    if (!(await isInsiderEvent(c, event)) && (await isVisibleTarget(event))) {
      await incrementStat(event.type, event.establishmentId, event.doctorId);
    }
    return c.json({ success: true });
  },

  establishmentStats: async (c: Context) => {
    const id = c.req.param('id')!;
    const query = validQuery<StatsQueryParams>(c);
    const access = await getAccess(c);
    const db = getDb();
    const [establishment] = await db.select().from(schema.establishments).where(eq(schema.establishments.id, id));
    if (!establishment) return notFound(c, `Establishment ${id} was not found`);
    if (!canManageEstablishment(access, id)) {
      return fail(c, 403, 'FORBIDDEN', 'You cannot view insights for this establishment');
    }

    const unlocked = access.platform || hasFeature(establishment, 'analytics');
    const window = statsWindow(unlocked ? query.days : 7);

    if (!unlocked) {
      const totals = await totalsBetween(window.from, window.to, id);
      return c.json({
        success: true,
        data: { days: window.days, locked: true, totals, previousTotals: null, daily: [], doctors: [] }
      });
    }

    const [totals, previousTotals, daily, doctorTotals] = await Promise.all([
      totalsBetween(window.from, window.to, id),
      totalsBetween(window.previousFrom, window.previousTo, id),
      dailyBetween(window.from, window.to, id),
      doctorTotalsBetween(window.from, window.to, id)
    ]);
    const statIds = doctorTotals.map(d => d.doctorId);
    const names = await db
      .select({ id: schema.doctors.id, fullName: schema.doctors.fullName })
      .from(schema.doctors)
      .where(statIds.length ? or(inArray(schema.doctors.id, statIds), affiliatedTo(id)) : affiliatedTo(id));
    const byDoctor = new Map(doctorTotals.map(({ doctorId, ...rest }) => [doctorId, rest]));
    const doctors = names
      .map(d => ({ doctorId: d.id, fullName: d.fullName, ...(byDoctor.get(d.id) ?? emptyTotals()) }))
      .sort((a, b) => b.views - a.views || a.fullName.localeCompare(b.fullName));

    return c.json({
      success: true,
      data: { days: window.days, locked: false, totals, previousTotals, daily, doctors }
    });
  },

  adminStats: async (c: Context) => {
    const { days } = validQuery<StatsQueryParams>(c);
    const today = istNow().date;
    const window = statsWindow(days, today);
    const db = getDb();
    const [totals, previousTotals, daily, topEstablishments, [doctorsListed], [establishmentsActive], [partnerPlansActive], [liveUpdatesToday]] =
      await Promise.all([
        totalsBetween(window.from, window.to),
        totalsBetween(window.previousFrom, window.previousTo),
        dailyBetween(window.from, window.to),
        topEstablishmentsBetween(window.from, window.to),
        db
          .select({ value: count() })
          .from(schema.doctors)
          .where(and(eq(schema.doctors.isActive, true), ne(schema.doctors.verificationStatus, 'Needs Review'))),
        db.select({ value: count() }).from(schema.establishments).where(eq(schema.establishments.isActive, true)),
        db
          .select({ value: count() })
          .from(schema.establishments)
          .where(
            and(
              eq(schema.establishments.plan, 'Partner'),
              or(isNull(schema.establishments.planExpiresAt), gte(schema.establishments.planExpiresAt, today))
            )
          ),
        db.select({ value: count() }).from(schema.liveUpdates).where(eq(schema.liveUpdates.date, today))
      ]);

    return c.json({
      success: true,
      data: {
        days: window.days,
        totals,
        previousTotals,
        daily,
        topEstablishments,
        counts: {
          doctorsListed: doctorsListed.value,
          establishmentsActive: establishmentsActive.value,
          partnerPlansActive: partnerPlansActive.value,
          liveUpdatesToday: liveUpdatesToday.value
        }
      }
    });
  }
};
