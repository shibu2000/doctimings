import type { Context } from 'hono';
import { and, asc, eq, gte, inArray, sql } from 'drizzle-orm';
import { getDb } from '../db/index.js';
import * as schema from '../db/schema.js';
import { notFound } from '../lib/http.js';
import { canSeeEstablishment, isPubliclyListed, publicEstablishment, withoutContact } from '../lib/access.js';
import { publicLive } from '../lib/live.js';
import { istNow } from '../lib/time.js';
import { SPECIALTIES } from '../validators/doctorValidator.js';
import { byBusiestTown, groupTowns, townOf, type Town } from '../lib/towns.js';

type Doctor = typeof schema.doctors.$inferSelect;
type Establishment = typeof schema.establishments.$inferSelect;

const specialtyKey = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

const countSpecialties = (doctors: Doctor[]) => {
  const counts = new Map<string, number>();
  for (const d of doctors) counts.set(d.specialty, (counts.get(d.specialty) ?? 0) + 1);
  return [...counts]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
};

const loadListings = async () => {
  const db = getDb();
  const [establishments, doctors] = await Promise.all([
    db.select().from(schema.establishments).where(eq(schema.establishments.isActive, true)).orderBy(asc(schema.establishments.name)),
    db.select().from(schema.doctors).where(eq(schema.doctors.isActive, true)).orderBy(asc(schema.doctors.fullName))
  ]);
  const visible = establishments.filter(e => canSeeEstablishment(null, e));
  const towns = groupTowns(visible);
  const townIdOf = new Map(towns.flatMap(t => t.establishmentIds.map(id => [id, t.id] as const)));
  const listedAt = (d: Doctor) => d.affiliatedEstablishmentIds.filter(id => townIdOf.has(id));
  return { establishments: visible, doctors: doctors.filter(isPubliclyListed), towns, townIdOf, listedAt };
};

const loadSittings = async (doctorIds: string[], establishmentIds: string[]) => {
  if (!doctorIds.length || !establishmentIds.length) return { schedules: [], overrides: [], live: [] };
  const db = getDb();
  const today = istNow().date;
  const [schedules, overrides, live] = await Promise.all([
    db
      .select()
      .from(schema.schedules)
      .where(
        and(
          inArray(schema.schedules.doctorId, doctorIds),
          inArray(schema.schedules.establishmentId, establishmentIds),
          eq(schema.schedules.isActive, true)
        )
      )
      .orderBy(asc(schema.schedules.startTime)),
    db
      .select()
      .from(schema.scheduleOverrides)
      .where(
        and(
          inArray(schema.scheduleOverrides.doctorId, doctorIds),
          inArray(schema.scheduleOverrides.establishmentId, establishmentIds),
          gte(schema.scheduleOverrides.date, today)
        )
      )
      .orderBy(asc(schema.scheduleOverrides.date)),
    db
      .select()
      .from(schema.liveUpdates)
      .where(
        and(
          eq(schema.liveUpdates.date, today),
          inArray(schema.liveUpdates.doctorId, doctorIds),
          inArray(schema.liveUpdates.establishmentId, establishmentIds)
        )
      )
  ]);
  return {
    schedules,
    overrides: overrides.map(({ internalNote: _note, reportedBy: _by, ...o }) => o),
    live
  };
};

type Sittings = Awaited<ReturnType<typeof loadSittings>>;

const sittingsOf = (sittings: Sittings, doctorId: string) => ({
  schedules: sittings.schedules.filter(s => s.doctorId === doctorId),
  overrides: sittings.overrides.filter(o => o.doctorId === doctorId),
  live: sittings.live.filter(u => u.doctorId === doctorId).map(publicLive)
});

const townSummary = (town: Town, doctorCount: number) => ({
  id: town.id,
  name: town.name,
  nameBn: town.nameBn,
  district: town.district,
  latitude: town.latitude,
  longitude: town.longitude,
  doctorCount,
  establishmentCount: town.establishmentIds.length
});

const unique = <T>(values: T[]) => [...new Set(values)];

export const directoryController = {
  getIndex: async (c: Context) => {
    const { establishments, doctors, towns, townIdOf, listedAt } = await loadListings();

    const townRows = towns
      .map(town => {
        const ids = new Set(town.establishmentIds);
        const local = doctors.filter(d => d.affiliatedEstablishmentIds.some(id => ids.has(id)));
        return {
          id: town.id,
          name: town.name,
          nameBn: town.nameBn,
          district: town.district,
          doctorCount: local.length,
          establishmentCount: town.establishmentIds.length,
          specialties: countSpecialties(local)
        };
      })
      .sort(byBusiestTown);

    return c.json({
      success: true,
      data: {
        towns: townRows,
        doctors: doctors.map(d => {
          const establishmentIds = listedAt(d);
          return {
            id: d.id,
            fullName: d.fullName,
            specialty: d.specialty,
            townIds: unique(establishmentIds.map(id => townIdOf.get(id)!)),
            establishmentIds,
            updatedAt: d.updatedAt
          };
        }),
        establishments: establishments.map(e => ({
          id: e.id,
          name: e.name,
          type: e.type,
          townId: townIdOf.get(e.id)!,
          updatedAt: e.updatedAt
        }))
      }
    });
  },

  getTown: async (c: Context) => {
    const townId = c.req.param('townId')!;
    const { establishments, doctors, towns, townIdOf, listedAt } = await loadListings();
    const town = towns.find(t => t.id === townId);
    if (!town) return notFound(c, `Town ${townId} was not found`);

    const inTown = new Set(town.establishmentIds);
    const local = doctors.filter(d => d.affiliatedEstablishmentIds.some(id => inTown.has(id)));
    const specialties = countSpecialties(local);

    const requested = c.req.query('specialty')?.trim();
    const specialty = requested
      ? ([...specialties.map(s => s.name), ...SPECIALTIES].find(name => specialtyKey(name) === specialtyKey(requested)) ?? null)
      : null;
    const matching = requested ? local.filter(d => specialty !== null && specialtyKey(d.specialty) === specialtyKey(specialty)) : local;

    const sittings = await loadSittings(matching.map(d => d.id), town.establishmentIds);
    const establishmentById = new Map(establishments.filter(e => inTown.has(e.id)).map(e => [e.id, e]));
    const listing = (e: Establishment) => ({ ...publicEstablishment(e), townId: town.id });

    const doctorRows = matching.map(d => {
      const affiliatedEstablishmentIds = listedAt(d);
      return {
        ...withoutContact(d),
        affiliatedEstablishmentIds,
        townIds: unique(affiliatedEstablishmentIds.map(id => townIdOf.get(id)!)),
        establishments: affiliatedEstablishmentIds.filter(id => inTown.has(id)).map(id => listing(establishmentById.get(id)!)),
        ...sittingsOf(sittings, d.id)
      };
    });

    const doctorsAt = (id: string) => matching.filter(d => d.affiliatedEstablishmentIds.includes(id)).length;
    const establishmentRows = [...establishmentById.values()]
      .map(e => ({ ...listing(e), doctorCount: doctorsAt(e.id) }))
      .filter(e => !requested || e.doctorCount > 0);

    return c.json({
      success: true,
      data: {
        town: townSummary(town, local.length),
        specialty,
        specialties,
        doctors: doctorRows,
        establishments: establishmentRows
      }
    });
  },

  getEstablishment: async (c: Context) => {
    const id = c.req.param('id')!;
    const db = getDb();
    const [establishment] = await db.select().from(schema.establishments).where(eq(schema.establishments.id, id));
    if (!establishment || !canSeeEstablishment(null, establishment)) return notFound(c, `Establishment ${id} was not found`);

    const doctors = (
      await db
        .select()
        .from(schema.doctors)
        .where(sql`${schema.doctors.affiliatedEstablishmentIds} @> ${JSON.stringify([id])}::jsonb`)
        .orderBy(asc(schema.doctors.fullName))
    ).filter(isPubliclyListed);

    const otherIds = unique(doctors.flatMap(d => d.affiliatedEstablishmentIds)).filter(other => other !== id);
    const [others, sittings] = await Promise.all([
      otherIds.length
        ? db.select().from(schema.establishments).where(inArray(schema.establishments.id, otherIds))
        : Promise.resolve([]),
      loadSittings(doctors.map(d => d.id), [id])
    ]);

    const town = townOf(establishment);
    const townIdOf = new Map([
      [id, town.id],
      ...others.filter(e => canSeeEstablishment(null, e)).map(e => [e.id, townOf(e).id] as const)
    ]);

    return c.json({
      success: true,
      data: {
        ...publicEstablishment(establishment),
        townId: town.id,
        town,
        doctorCount: doctors.length,
        doctors: doctors.map(d => {
          const affiliatedEstablishmentIds = d.affiliatedEstablishmentIds.filter(other => townIdOf.has(other));
          return {
            ...withoutContact(d),
            affiliatedEstablishmentIds,
            townIds: unique(affiliatedEstablishmentIds.map(other => townIdOf.get(other)!)),
            ...sittingsOf(sittings, d.id)
          };
        })
      }
    });
  }
};
