import { useQuery } from '@tanstack/react-query';
import { api } from './api';
import { ESTABLISHMENT_TYPES, SPECIALTIES } from './constants';
import type { Meta } from './types';

export const META_KEY = ['meta'] as const;

const FALLBACK: Meta = { specialties: SPECIALTIES, establishmentTypes: ESTABLISHMENT_TYPES, plans: ['Free', 'Partner'] };

export const useMeta = (): Meta => {
  const { data } = useQuery({ queryKey: META_KEY, queryFn: api.meta, staleTime: 6 * 60 * 60 * 1000, gcTime: Infinity });
  return data ?? FALLBACK;
};
