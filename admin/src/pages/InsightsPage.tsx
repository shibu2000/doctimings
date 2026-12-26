import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { BarChart3, Building2, Crown, Radio, Stethoscope, type LucideIcon } from 'lucide-react';
import { api } from '../lib/api';
import { METRICS, RANGES, formatCount, parseDays, type Metric } from '../lib/stats';
import { formatDayMonth } from '../lib/time';
import type { PlatformStats } from '../lib/types';
import { DailyChart, DailyTable } from '../components/stats/DailyChart';
import { KpiTile } from '../components/stats/KpiTile';
import { Card, CardHeader, EmptyState, LoadError, Loading, PageHeader, Segmented } from '../components/ui/Layout';
import { cn } from '../lib/cn';

const CountTile = ({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: number }) => (
  <div className="flex items-center gap-3 rounded-xl border border-border bg-surface px-4 py-3">
    <span className="grid place-items-center w-9 h-9 rounded-lg bg-primary-tint text-primary shrink-0">
      <Icon className="w-[18px] h-[18px]" aria-hidden />
    </span>
    <div className="min-w-0">
      <p className="text-lg font-semibold text-ink tabular-nums leading-tight">{formatCount(value)}</p>
      <p className="text-xs text-subtle truncate">{label}</p>
    </div>
  </div>
);

const InsightsBody = ({ stats, fetching }: { stats: PlatformStats; fetching: boolean }) => {
  const [metric, setMetric] = useState<Metric>('views');
  const selected = METRICS.find(m => m.key === metric)!;
  const first = stats.daily[0]?.date;
  const last = stats.daily[stats.daily.length - 1]?.date;
  const range = first && last ? `${formatDayMonth(first)} – ${formatDayMonth(last)}` : '';

  return (
    <div className={cn('space-y-6 transition-opacity', fetching && 'opacity-60')} aria-busy={fetching}>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <CountTile icon={Stethoscope} label="Doctors listed" value={stats.counts.doctorsListed} />
        <CountTile icon={Building2} label="Active establishments" value={stats.counts.establishmentsActive} />
        <CountTile icon={Crown} label="Partner plans active" value={stats.counts.partnerPlansActive} />
        <CountTile icon={Radio} label="Live updates today" value={stats.counts.liveUpdatesToday} />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {METRICS.map(m => (
          <KpiTile
            key={m.key}
            label={m.label}
            icon={m.icon}
            hint={m.hint}
            value={stats.totals[m.key]}
            previous={stats.previousTotals[m.key]}
            selected={metric === m.key}
            onSelect={() => setMetric(m.key)}
          />
        ))}
      </div>

      <Card>
        <CardHeader title={`${selected.label} per day`} description={`${range} · choose a tile above to switch the chart`} />
        <div className="px-3 sm:px-5 pb-5">
          <DailyChart daily={stats.daily} metric={metric} label={selected.label} unit={selected.singular} />
          <DailyTable daily={stats.daily} caption={`Patient activity per day, ${range}`} />
        </div>
      </Card>

      <Card>
        <CardHeader title="Top establishments" description="Ranked by profile views in this period." />
        {stats.topEstablishments.length === 0 ? (
          <EmptyState icon={<BarChart3 className="w-10 h-10" />} title="No patient activity yet" description="Views, calls, directions and shares will show here as patients use the app." />
        ) : (
          <div className="overflow-x-auto border-t border-soft">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs font-medium uppercase tracking-wide text-subtle">
                  <th scope="col" className="px-5 py-2.5 font-medium">Establishment</th>
                  {METRICS.map(m => (
                    <th key={m.key} scope="col" className="px-3 py-2.5 font-medium text-right whitespace-nowrap">
                      {m.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-soft">
                {stats.topEstablishments.map((e, i) => (
                  <tr key={e.establishmentId} className="hover:bg-canvas">
                    <td className="px-5 py-2.5">
                      <span className="inline-flex items-center gap-2.5">
                        <span className="w-5 text-xs text-faint tabular-nums">{i + 1}</span>
                        <Link to={`/establishments/${e.establishmentId}`} className="font-medium text-ink hover:text-primary">
                          {e.name}
                        </Link>
                      </span>
                    </td>
                    {METRICS.map(m => (
                      <td key={m.key} className={cn('px-3 py-2.5 text-right tabular-nums', m.key === metric ? 'font-semibold text-ink' : 'text-muted')}>
                        {formatCount(e[m.key])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
};

export const InsightsPage = () => {
  const [params, setParams] = useSearchParams();
  const days = parseDays(params.get('days'));
  const query = useQuery({
    queryKey: ['stats', 'platform', days],
    queryFn: () => api.platformStats(days),
    placeholderData: keepPreviousData,
    staleTime: 60_000
  });

  return (
    <>
      <PageHeader
        title="Insights"
        subtitle="How patients use listings. These numbers never change search order."
        actions={
          <Segmented
            label="Date range"
            value={`${days}`}
            onChange={value => setParams(value === '7' ? {} : { days: value }, { replace: true })}
            options={RANGES}
          />
        }
      />
      {query.data ? (
        <InsightsBody stats={query.data} fetching={query.isFetching && query.isPlaceholderData} />
      ) : query.error ? (
        <LoadError error={query.error} onRetry={() => query.refetch()} />
      ) : (
        <Loading label="Loading insights…" />
      )}
    </>
  );
};
