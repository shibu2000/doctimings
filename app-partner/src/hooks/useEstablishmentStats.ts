import { useQuery } from '@tanstack/react-query';
import { api } from '../services/api';
import { EstablishmentStats, StatRange } from '../types';

export class StatsError extends Error {
  constructor(
    message: string,
    readonly offline: boolean,
    readonly status?: number
  ) {
    super(message);
  }
}

export const STATS_QUERY = 'establishment-stats';

export const useEstablishmentStats = (establishmentId: string | null, days: StatRange, enabled = true) =>
  useQuery<EstablishmentStats, StatsError>({
    queryKey: [STATS_QUERY, establishmentId, days],
    enabled: Boolean(establishmentId) && enabled,
    staleTime: 60_000,
    queryFn: async () => {
      const res = await api.getEstablishmentStats(establishmentId as string, days);
      if (!res.success || !res.data) {
        throw new StatsError(res.error?.message || 'Could not load insights.', res.error?.code === 'NETWORK', res.status);
      }
      return res.data;
    },
    retry: (count, error) => count < 1 && (error.status ?? 0) >= 500,
    placeholderData: (previous, previousQuery) => (previousQuery?.queryKey[1] === establishmentId ? previous : undefined),
  });
