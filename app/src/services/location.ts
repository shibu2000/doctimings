import * as Location from 'expo-location';
import { LocationItem } from '../types';
import { distanceKm } from './doctorMapper';
import type { Town } from './api';

const NEAR_TOWN_KM = 15;

export const MEDINIPUR: LocationItem = {
  id: 'medinipur-sadar',
  name: 'Medinipur',
  nameBn: 'মেদিনীপুর',
  district: 'Paschim Medinipur',
  districtBn: 'পশ্চিম মেদিনীপুর',
  state: 'West Bengal',
  pincode: '',
  latitude: 22.4257,
  longitude: 87.3199
};

export type LocationFailure = 'denied' | 'off' | 'timeout' | 'error';

export type DetectResult =
  | { ok: true; latitude: number; longitude: number }
  | { ok: false; reason: LocationFailure };

const GPS_TIMEOUT_MS = 12000;
const LAST_KNOWN_MAX_AGE_MS = 10 * 60 * 1000;

const withTimeout = <T>(promise: Promise<T>, ms: number): Promise<T | null> => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<null>(resolve => {
    timer = setTimeout(() => resolve(null), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
};

export const detectCoords = async (): Promise<DetectResult> => {
  try {
    const permission = await Location.requestForegroundPermissionsAsync();
    if (!permission.granted) return { ok: false, reason: 'denied' };
    if (!(await Location.hasServicesEnabledAsync())) return { ok: false, reason: 'off' };
    const position = await withTimeout(
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      GPS_TIMEOUT_MS
    );
    const fix = position ?? (await Location.getLastKnownPositionAsync({ maxAge: LAST_KNOWN_MAX_AGE_MS }));
    if (!fix) return { ok: false, reason: 'timeout' };
    return { ok: true, latitude: fix.coords.latitude, longitude: fix.coords.longitude };
  } catch {
    return { ok: false, reason: 'error' };
  }
};

export const locationFromCoords = (towns: Town[], latitude: number, longitude: number): LocationItem => {
  let nearest: { town: Town; km: number } | null = null;
  for (const town of towns) {
    const km = distanceKm({ latitude, longitude }, town);
    if (!nearest || km < nearest.km) nearest = { town, km };
  }
  const close = nearest && nearest.km <= NEAR_TOWN_KM ? nearest.town : null;
  return {
    id: 'current-location',
    name: close ? `Near ${close.name}` : 'Your location',
    nameBn: close ? `${close.nameBn}-এর কাছে` : 'আপনার অবস্থান',
    district: close?.district ?? '',
    districtBn: close?.districtBn ?? '',
    state: 'West Bengal',
    pincode: '',
    latitude,
    longitude
  };
};
