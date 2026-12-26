import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Lock } from 'lucide-react';
import { api } from '../../lib/api';
import { isPartner, planState } from '../../lib/plans';
import { METRICS, changeBetween, formatCount, plural } from '../../lib/stats';
import type { Establishment } from '../../lib/types';
import { cn } from '../../lib/cn';
import { Button } from '../ui/Button';
import { Card, CardHeader } from '../ui/Layout';
import { Sparkline } from './Sparkline';

const DAYS = 30;
const TOP_DOCTORS = 5;

export const PatientInterestCard = ({ establishment, today }: { establishment: Establishment; today: string }) => {
  const query = useQuery({
    queryKey: ['stats', 'establishment', establishment.id, DAYS],
    queryFn: () => api.establishmentStats(establishment.id, DAYS),
    staleTime: 60_000
  });
  const stats = query.data;
  const free = !isPartner(planState(establishment, today));
  const doctors = stats?.doctors.filter(d => d.views > 0).slice(0, TOP_DOCTORS) ?? [];
  const viewsChange = stats?.previousTotals ? changeBetween(stats.totals.views, stats.previousTotals.views) : null;

  return (
    <Card>
      <CardHeader title="Patient interest" description={`Last ${DAYS} days`} />
      <div className="px-5 pb-4 space-y-4">
        {query.error ? (
          <div className="text-sm text-muted">
            <p>Could not load patient interest.</p>
            <Button variant="outline" size="sm" className="mt-2" onClick={() => query.refetch()}>
              Try again
            </Button>
          </div>
        ) : !stats ? (
          <div className="space-y-3" aria-busy="true" aria-label="Loading patient interest">
            <div className="h-8 rounded-md bg-soft animate-pulse" />
            <div className="grid grid-cols-2 gap-2">
              {METRICS.map(m => (
                <div key={m.key} className="h-12 rounded-md bg-soft animate-pulse" />
              ))}
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-2xl font-semibold text-ink tabular-nums leading-none">{formatCount(stats.totals.views)}</p>
                <p className="mt-1 text-xs text-subtle">
                  profile views
                  {viewsChange && viewsChange.direction !== 'flat' && (
                    <span className={cn('ml-1 font-medium', viewsChange.direction === 'up' ? 'text-success-ink' : 'text-danger')}>
                      {viewsChange.direction === 'up' ? '↑' : '↓'} {viewsChange.label}
                    </span>
                  )}
                </p>
              </div>
              <Sparkline
                values={stats.daily.map(d => d.views)}
                label={`Profile views per day over the last ${DAYS} days`}
                className="w-28 h-8 shrink-0"
              />
            </div>
            <dl className="grid grid-cols-3 gap-2 text-center">
              {METRICS.filter(m => m.key !== 'views').map(m => (
                <div key={m.key} className="flex flex-col-reverse rounded-lg bg-canvas px-2 py-2">
                  <dt className="text-[11px] text-subtle">{m.label}</dt>
                  <dd className="text-base font-semibold text-ink tabular-nums">{formatCount(stats.totals[m.key])}</dd>
                </div>
              ))}
            </dl>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-subtle mb-1.5">Most viewed doctors</p>
              {doctors.length ? (
                <ol className="space-y-1">
                  {doctors.map(d => (
                    <li key={d.doctorId} className="flex items-center justify-between gap-2 text-sm">
                      <Link to={`/doctors/${d.doctorId}`} className="truncate text-ink hover:text-primary">
                        {d.fullName}
                      </Link>
                      <span className="text-xs text-subtle tabular-nums shrink-0">{plural(d.views, 'view')}</span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-sm text-subtle">No doctor views yet.</p>
              )}
            </div>
          </>
        )}
        {free && (
          <p className="flex gap-2 rounded-lg bg-warning-soft px-3 py-2 text-xs text-warning-ink">
            <Lock className="w-3.5 h-3.5 mt-0.5 shrink-0" aria-hidden />
            <span>On the free listing the clinic itself only sees a locked 7-day total. Admins always see the full data.</span>
          </p>
        )}
      </div>
    </Card>
  );
};
