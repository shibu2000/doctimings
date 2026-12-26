import type * as schema from '../db/schema.js';
import { KNOWN_TOWNS, type KnownTown } from '../data/knownTowns.js';
import { calculateHaversineDistanceKm } from '../controllers/searchController.js';

const MATCH_RADIUS_KM = 6;

export const DEFAULT_TOWN_ID = 'medinipur-sadar';

type Locatable = Pick<
  typeof schema.establishments.$inferSelect,
  'id' | 'name' | 'address' | 'district' | 'subDistrict' | 'latitude' | 'longitude'
>;

export interface TownRef {
  id: string;
  name: string;
  nameBn: string | null;
  district: string;
}

export interface Town extends TownRef {
  latitude: number;
  longitude: number;
  establishmentIds: string[];
}

const slug = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

const nearestKnownTown = (e: Locatable) => {
  let nearest: KnownTown | null = null;
  let nearestKm = Infinity;
  for (const town of KNOWN_TOWNS) {
    const km = calculateHaversineDistanceKm(e.latitude, e.longitude, town.latitude, town.longitude);
    if (km <= MATCH_RADIUS_KM && km < nearestKm) {
      nearest = town;
      nearestKm = km;
    }
  }
  return nearest;
};

const locate = (e: Locatable) => {
  const nearest = nearestKnownTown(e);
  const text = `${e.name} ${e.address}`.toLowerCase();
  const town = nearest ?? KNOWN_TOWNS.find(t => t.district === e.district && text.includes(t.name.toLowerCase()));
  const name = town?.name ?? (e.subDistrict || e.district);
  const district = town?.district ?? e.district;
  const ref: TownRef = { id: town?.id ?? slug(`${name}-${district}`), name, nameBn: town?.nameBn ?? null, district };
  return { ref, nearest };
};

export const townOf = (e: Locatable): TownRef => locate(e).ref;

const round6 = (value: number) => Math.round(value * 1e6) / 1e6;

export const groupTowns = (establishments: Locatable[]): Town[] => {
  const buckets = new Map<string, TownRef & { anchor: KnownTown | null; members: Locatable[] }>();
  for (const e of establishments) {
    const { ref, nearest } = locate(e);
    const bucket = buckets.get(ref.id) ?? { ...ref, anchor: nearest, members: [] };
    bucket.members.push(e);
    buckets.set(ref.id, bucket);
  }
  return [...buckets.values()].map(({ anchor, members, ...ref }) => {
    const centroid = (key: 'latitude' | 'longitude') => round6(members.reduce((sum, m) => sum + m[key], 0) / members.length);
    return {
      ...ref,
      latitude: anchor ? anchor.latitude : centroid('latitude'),
      longitude: anchor ? anchor.longitude : centroid('longitude'),
      establishmentIds: members.map(m => m.id)
    };
  });
};

export const byBusiestTown = <T extends { name: string; doctorCount: number }>(a: T, b: T) =>
  b.doctorCount - a.doctorCount || a.name.localeCompare(b.name);
