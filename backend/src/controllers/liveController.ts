import type { Context } from 'hono';
import { and, eq, sql } from 'drizzle-orm';
import { getDb } from '../db/index.js';
import * as schema from '../db/schema.js';
import { recordAudit } from '../lib/audit.js';
import { badRequest, currentUser, fail, newId, notFound, validBody, validQuery } from '../lib/http.js';
import { accessIfSignedIn, canManageSitting, canSeeSitting, getAccess } from '../lib/access.js';
import { sessionsOnDate } from '../lib/availability.js';
import { hasFeature } from '../lib/plans.js';
import { liveToday, publicLive } from '../lib/live.js';
import { istNow } from '../lib/time.js';
import type { LiveQueryParams, UpdateLiveInput } from '../validators/liveValidator.js';

const STATUS_LABELS: Record<string, string> = { late: 'Running late', arrived: 'In chamber', left: 'Left for the day' };

const loadSitting = async (doctorId: string, establishmentId: string) => {
  const db = getDb();
  const [[doctor], [establishment]] = await Promise.all([
    db.select().from(schema.doctors).where(eq(schema.doctors.id, doctorId)),
    db.select().from(schema.establishments).where(eq(schema.establishments.id, establishmentId))
  ]);
  return { doctor, establishment };
};

const sittingFilter = (doctorId: string, establishmentId: string, date: string) =>
  and(
    eq(schema.liveUpdates.doctorId, doctorId),
    eq(schema.liveUpdates.establishmentId, establishmentId),
    eq(schema.liveUpdates.date, date)
  );

export const liveController = {
  getLive: async (c: Context) => {
    const { doctorId, establishmentId } = validQuery<LiveQueryParams>(c);
    const db = getDb();
    const [updates, doctors, establishments, viewer] = await Promise.all([
      liveToday(),
      db.select().from(schema.doctors),
      db.select().from(schema.establishments),
      accessIfSignedIn(c)
    ]);
    const doctorMap = new Map(doctors.map(d => [d.id, d]));
    const establishmentMap = new Map(establishments.map(e => [e.id, e]));

    const data = updates
      .filter(
        u =>
          (!doctorId || u.doctorId === doctorId) &&
          (!establishmentId || u.establishmentId === establishmentId) &&
          canSeeSitting(viewer, doctorMap.get(u.doctorId), establishmentMap.get(u.establishmentId))
      )
      .map(u => (viewer && canManageSitting(viewer, u.doctorId, u.establishmentId) ? u : publicLive(u)));

    return c.json({ success: true, data, date: istNow().date });
  },

  updateLive: async (c: Context) => {
    const doctorId = c.req.param('doctorId')!;
    const establishmentId = c.req.param('establishmentId')!;
    const body = validBody<UpdateLiveInput>(c);
    const access = await getAccess(c);
    const db = getDb();

    const { doctor, establishment } = await loadSitting(doctorId, establishmentId);
    if (!doctor || !establishment) return notFound(c, 'Doctor or establishment was not found');
    if (!canManageSitting(access, doctorId, establishmentId)) {
      return fail(c, 403, 'FORBIDDEN', 'You cannot post live updates for this doctor here');
    }
    if (!access.platform && !hasFeature(establishment, 'live_status')) {
      return fail(c, 402, 'PLAN_REQUIRED', 'Live status is part of the DocTimings Partner plan');
    }

    const today = istNow().date;
    const [schedules, overrides, [existing]] = await Promise.all([
      db.select().from(schema.schedules).where(and(eq(schema.schedules.doctorId, doctorId), eq(schema.schedules.establishmentId, establishmentId))),
      db
        .select()
        .from(schema.scheduleOverrides)
        .where(and(eq(schema.scheduleOverrides.doctorId, doctorId), eq(schema.scheduleOverrides.establishmentId, establishmentId), eq(schema.scheduleOverrides.date, today))),
      db.select().from(schema.liveUpdates).where(sittingFilter(doctorId, establishmentId, today))
    ]);
    if (!sessionsOnDate(today, schedules, overrides).sessions.length) {
      return badRequest(c, `${doctor.fullName} has no session here today`);
    }

    const status = body.status ?? existing?.status;
    if (!status) return badRequest(c, 'Choose a status first');

    const actor = currentUser(c)!;
    const statusChanged = Boolean(existing && status !== existing.status);
    const { advanceToken, ...fields } = body;
    const values = {
      status,
      expectedAt: status === 'late' ? (fields.expectedAt ?? existing?.expectedAt ?? null) : null,
      currentToken: fields.currentToken !== undefined ? fields.currentToken : (existing?.currentToken ?? null),
      tokensFull: fields.tokensFull ?? existing?.tokensFull ?? false,
      note: fields.note ?? (statusChanged ? '' : (existing?.note ?? '')),
      updatedBy: actor.name,
      updatedAt: new Date()
    };
    if (status === 'late' && !values.expectedAt) return badRequest(c, 'Add the expected arrival time');

    const [live] = await db
      .insert(schema.liveUpdates)
      .values({ id: newId('LIV'), doctorId, establishmentId, date: today, ...values, currentToken: advanceToken ? 1 : values.currentToken })
      .onConflictDoUpdate({
        target: [schema.liveUpdates.doctorId, schema.liveUpdates.establishmentId, schema.liveUpdates.date],
        set: advanceToken ? { ...values, currentToken: sql`coalesce(${schema.liveUpdates.currentToken}, 0) + 1` } : values
      })
      .returning();

    if (body.status && body.status !== existing?.status) {
      await recordAudit(db, actor, {
        action: 'Posted live status',
        entityType: 'Doctor',
        entityId: doctorId,
        entityName: doctor.fullName,
        details: `${STATUS_LABELS[status]} at ${establishment.name}${live.expectedAt ? `, expected ${live.expectedAt}` : ''}`
      });
    }

    return c.json({ success: true, data: live });
  },

  clearLive: async (c: Context) => {
    const doctorId = c.req.param('doctorId')!;
    const establishmentId = c.req.param('establishmentId')!;
    if (!canManageSitting(await getAccess(c), doctorId, establishmentId)) {
      return fail(c, 403, 'FORBIDDEN', 'You cannot change live updates for this doctor here');
    }
    await getDb().delete(schema.liveUpdates).where(sittingFilter(doctorId, establishmentId, istNow().date));
    return c.json({ success: true, message: 'Live status cleared' });
  }
};
