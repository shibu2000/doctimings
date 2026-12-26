import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SPECIALTIES } from '../constants/specialties';
import { api } from '../services/api';
import { PlatformMeta } from '../types';

const META_KEY = '@doctimings_partner_meta';

const FALLBACK: PlatformMeta = { specialties: [...SPECIALTIES], establishmentTypes: [], plans: [] };

const isStringList = (value: unknown): value is string[] => Array.isArray(value) && value.every(v => typeof v === 'string');

const isMeta = (value: unknown): value is PlatformMeta => {
  const meta = value as PlatformMeta | null;
  return Boolean(meta && isStringList(meta.specialties) && meta.specialties.length > 0 && isStringList(meta.establishmentTypes) && isStringList(meta.plans));
};

let memory: PlatformMeta | null = null;
let fresh = false;
let inflight: Promise<PlatformMeta | null> | null = null;

const readStored = async () => {
  try {
    const raw = await AsyncStorage.getItem(META_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    return isMeta(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

const fetchMeta = () => {
  inflight ??= api.getMeta().then(res => {
    inflight = null;
    if (!res.success || !isMeta(res.data)) return null;
    memory = res.data;
    fresh = true;
    AsyncStorage.setItem(META_KEY, JSON.stringify(res.data)).catch(() => undefined);
    return memory;
  });
  return inflight;
};

export const useMeta = () => {
  const [meta, setMeta] = useState<PlatformMeta>(memory ?? FALLBACK);

  useEffect(() => {
    if (fresh) return;
    let alive = true;
    const apply = (next: PlatformMeta | null) => {
      if (alive && next) setMeta(next);
    };
    if (!memory) {
      readStored().then(stored => {
        if (stored && !memory) memory = stored;
        apply(memory);
      });
    }
    fetchMeta().then(apply);
    return () => {
      alive = false;
    };
  }, []);

  return meta;
};

export const useSpecialties = () => useMeta().specialties;

export const sortBySpecialtyOrder = (values: string[], order: string[]) => {
  const rank = new Map(order.map((s, i) => [s, i]));
  return [...values].sort((a, b) => (rank.get(a) ?? order.length) - (rank.get(b) ?? order.length) || a.localeCompare(b));
};
