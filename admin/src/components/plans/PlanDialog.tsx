import { useState } from 'react';
import { api } from '../../lib/api';
import { useAction } from '../../lib/directory';
import { RENEWAL_PICKS, isPartner, planState, renewalBase } from '../../lib/plans';
import { addMonths, formatShortDate } from '../../lib/time';
import type { Establishment } from '../../lib/types';
import { cn } from '../../lib/cn';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { TextInput } from '../ui/Field';

interface Props {
  establishment: Establishment;
  today: string;
  onClose: () => void;
}

export const PlanDialog = ({ establishment, today, onClose }: Props) => {
  const extending = isPartner(planState(establishment, today));
  const base = renewalBase(establishment, today);
  const [until, setUntil] = useState(() => addMonths(base, 1));
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(until) && until >= today;
  const save = useAction(
    (planExpiresAt: string) => api.updateEstablishment(establishment.id, { plan: 'Partner', planExpiresAt }),
    { success: (_, planExpiresAt) => `${establishment.name} is on Partner until ${formatShortDate(planExpiresAt)}`, onDone: onClose }
  );

  return (
    <Dialog
      open
      onClose={onClose}
      title={extending ? 'Extend Partner plan' : 'Activate Partner plan'}
      description={
        extending ? (
          <>
            {establishment.name} is paid until <span className="font-medium text-ink">{formatShortDate(establishment.planExpiresAt ?? today)}</span>. The new period
            continues from there.
          </>
        ) : (
          <>{establishment.name} gets live status from today.</>
        )
      }
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={!valid} loading={save.isPending} onClick={() => save.mutate(until)}>
            {extending ? 'Extend plan' : 'Activate plan'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div>
          <p className="mb-1.5 text-sm font-medium text-ink">Paid until</p>
          <div className="grid grid-cols-3 gap-2">
            {RENEWAL_PICKS.map(pick => {
              const date = addMonths(base, pick.months);
              const active = date === until;
              return (
                <button
                  key={pick.months}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setUntil(date)}
                  className={cn(
                    'rounded-lg border px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                    active ? 'border-primary bg-primary-soft/60 text-primary-dark' : 'border-border bg-surface text-ink hover:border-primary/50'
                  )}
                >
                  <span className="block text-sm font-semibold">{pick.label}</span>
                  <span className="block text-xs text-muted">{formatShortDate(date)}</span>
                </button>
              );
            })}
          </div>
        </div>
        <TextInput type="date" label="Or choose a date" min={today} value={until} onChange={e => setUntil(e.target.value)} error={until && !valid ? 'Choose today or a later date' : undefined} />
        <p className="rounded-lg bg-canvas border border-border px-3 py-2 text-xs text-muted">
          Collect the payment by UPI or invoice first. Live status for the clinic team switches off by itself after this date.
        </p>
      </div>
    </Dialog>
  );
};
