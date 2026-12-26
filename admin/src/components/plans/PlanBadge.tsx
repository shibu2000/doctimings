import { Sparkles } from 'lucide-react';
import { planState } from '../../lib/plans';
import { daysBetween } from '../../lib/time';
import type { Establishment } from '../../lib/types';
import { Badge } from '../ui/Badge';

export const PlanBadge = ({ establishment, today, showFree }: { establishment: Establishment; today: string; showFree?: boolean }) => {
  const state = planState(establishment, today);
  if (state === 'free') return showFree ? <Badge>Free listing</Badge> : null;
  if (state === 'expired') return <Badge tone="red">Partner expired</Badge>;
  if (state === 'expiring') {
    const days = daysBetween(today, establishment.planExpiresAt!);
    return (
      <Badge tone="amber">
        <Sparkles className="w-3 h-3" />
        Partner · {days === 0 ? 'ends today' : `${days}d left`}
      </Badge>
    );
  }
  return (
    <Badge tone="teal">
      <Sparkles className="w-3 h-3" />
      Partner
    </Badge>
  );
};
