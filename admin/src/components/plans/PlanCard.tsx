import { useState } from 'react';
import { CalendarPlus, Check, Lock, Sparkles } from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { useAction } from '../../lib/directory';
import { TRIAL_DAYS, isPartner, planState, trialEnd } from '../../lib/plans';
import { daysBetween, formatShortDate } from '../../lib/time';
import type { Establishment } from '../../lib/types';
import { cn } from '../../lib/cn';
import { Button } from '../ui/Button';
import { ConfirmDialog } from '../ui/Dialog';
import { Card } from '../ui/Layout';
import { PlanBadge } from './PlanBadge';
import { PlanDialog } from './PlanDialog';

const remaining = (days: number) => (days === 0 ? 'ends today' : days === 1 ? '1 day left' : `${days} days left`);

export const PlanCard = ({ establishment, today }: { establishment: Establishment; today: string }) => {
  const { isAdmin } = useAuth();
  const [renewing, setRenewing] = useState(false);
  const [confirmFree, setConfirmFree] = useState(false);
  const state = planState(establishment, today);
  const partner = isPartner(state);
  const expiresAt = establishment.planExpiresAt;

  const trial = useAction(() => api.updateEstablishment(establishment.id, { plan: 'Partner', planExpiresAt: trialEnd(today) }), {
    success: () => `Free trial started until ${formatShortDate(trialEnd(today))}`
  });
  const moveToFree = useAction(() => api.updateEstablishment(establishment.id, { plan: 'Free', planExpiresAt: null }), {
    success: `${establishment.name} moved to the free listing`,
    onDone: () => setConfirmFree(false)
  });

  const summary = (() => {
    if (state === 'free') return 'Free listing. Patients see timings and contact details as usual.';
    if (state === 'expired') return `Ended on ${formatShortDate(expiresAt!)} (${daysBetween(expiresAt!, today)} days ago).`;
    if (!expiresAt) return 'Partner plan with no end date.';
    return `Paid until ${formatShortDate(expiresAt)} · ${remaining(daysBetween(today, expiresAt))}`;
  })();

  return (
    <Card>
      <div className="px-5 py-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium uppercase tracking-wide text-muted">Plan</p>
          <PlanBadge establishment={establishment} today={today} showFree />
        </div>
        <p className={cn('text-sm', state === 'expiring' ? 'text-warning font-medium' : state === 'expired' ? 'text-danger font-medium' : 'text-ink')}>{summary}</p>
        <p className="flex items-start gap-2 text-sm text-muted">
          {partner ? <Check className="w-4 h-4 mt-0.5 text-success shrink-0" /> : <Lock className="w-4 h-4 mt-0.5 shrink-0" />}
          {partner ? 'Clinic team can post live status and tokens.' : 'Live status by the clinic team is a Partner feature.'}
        </p>
        <p className="text-xs text-muted">Search ranking is the same on every plan. The DocTimings desk can post live updates on any plan.</p>

        {isAdmin && (
          <div className="flex flex-wrap gap-2 pt-3 border-t border-border">
            {partner ? (
              <>
                <Button size="sm" icon={<CalendarPlus className="w-3.5 h-3.5" />} onClick={() => setRenewing(true)}>
                  Extend
                </Button>
                <Button variant="danger-ghost" size="sm" onClick={() => setConfirmFree(true)}>
                  Move to Free
                </Button>
              </>
            ) : (
              <>
                <Button size="sm" icon={<Sparkles className="w-3.5 h-3.5" />} onClick={() => setRenewing(true)}>
                  {state === 'expired' ? 'Renew Partner plan' : 'Activate Partner plan'}
                </Button>
                {state === 'free' && (
                  <Button variant="outline" size="sm" loading={trial.isPending} onClick={() => trial.mutate(undefined)}>
                    Start {TRIAL_DAYS}-day free trial
                  </Button>
                )}
                {state === 'expired' && (
                  <Button variant="ghost" size="sm" onClick={() => setConfirmFree(true)}>
                    Move to Free
                  </Button>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {renewing && <PlanDialog establishment={establishment} today={today} onClose={() => setRenewing(false)} />}
      <ConfirmDialog
        open={confirmFree}
        onClose={() => setConfirmFree(false)}
        onConfirm={() => moveToFree.mutate(undefined)}
        loading={moveToFree.isPending}
        title={`Move ${establishment.name} to Free?`}
        description="The clinic team loses live status right away. Their listing, doctors and timings stay exactly as they are."
        confirmLabel="Move to Free"
      />
    </Card>
  );
};
