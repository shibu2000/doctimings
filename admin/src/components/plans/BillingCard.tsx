import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarPlus, Phone, Wallet } from 'lucide-react';
import type { Directory } from '../../lib/directory';
import { isPartner, planDueList, planState, PLAN_ALERT_DAYS } from '../../lib/plans';
import { daysBetween, formatShortDate } from '../../lib/time';
import type { Establishment } from '../../lib/types';
import { Button } from '../ui/Button';
import { Card, CardHeader } from '../ui/Layout';
import { PlanDialog } from './PlanDialog';

const dueLabel = (establishment: Establishment, today: string) => {
  const days = daysBetween(today, establishment.planExpiresAt!);
  if (days < 0) return { text: `Ended ${-days === 1 ? 'yesterday' : `${-days} days ago`}`, className: 'text-danger' };
  if (days === 0) return { text: 'Ends today', className: 'text-warning' };
  return { text: `Ends in ${days} day${days === 1 ? '' : 's'} · ${formatShortDate(establishment.planExpiresAt!)}`, className: 'text-warning' };
};

export const BillingCard = ({ directory }: { directory: Directory }) => {
  const today = directory.today.date;
  const [extending, setExtending] = useState<Establishment | null>(null);
  const due = planDueList(directory.establishments, today);
  const partners = directory.establishments.filter(e => isPartner(planState(e, today))).length;

  return (
    <Card>
      <CardHeader
        title="Billing"
        description={`${partners} clinic${partners === 1 ? '' : 's'} on Partner · renewals due`}
        actions={
          <Link to="/establishments?plan=partner" className="text-sm font-medium text-primary hover:underline">
            All
          </Link>
        }
      />
      {due.length ? (
        <ul className="divide-y divide-border border-t border-border">
          {due.map(e => {
            const label = dueLabel(e, today);
            return (
              <li key={e.id} className="px-5 py-3 space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Link to={`/establishments/${e.id}`} className="block text-sm font-medium text-ink hover:text-primary truncate">
                      {e.name}
                    </Link>
                    <p className={`text-xs font-medium ${label.className}`}>{label.text}</p>
                  </div>
                  <Button variant="secondary" size="sm" icon={<CalendarPlus className="w-3.5 h-3.5" />} onClick={() => setExtending(e)}>
                    Extend
                  </Button>
                </div>
                {e.phone && (
                  <a href={`tel:${e.phone}`} className="inline-flex items-center gap-1 text-xs text-muted hover:text-primary">
                    <Phone className="w-3 h-3" />
                    {e.phone}
                  </a>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="flex items-center gap-2 px-5 pb-4 text-sm text-muted">
          <Wallet className="w-4 h-4" />
          No renewals due in the next {PLAN_ALERT_DAYS} days.
        </p>
      )}
      {extending && <PlanDialog establishment={extending} today={today} onClose={() => setExtending(null)} />}
    </Card>
  );
};
