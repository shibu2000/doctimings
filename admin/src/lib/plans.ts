import { addDays, daysBetween } from './time';
import type { Establishment } from './types';

export const PLAN_ALERT_DAYS = 14;

export const TRIAL_DAYS = 30;

export const BILLING_LOOKBACK_DAYS = 30;

export type PlanState = 'free' | 'partner' | 'expiring' | 'expired';

type Planned = Pick<Establishment, 'plan' | 'planExpiresAt'>;

export const planState = (establishment: Planned, today: string): PlanState => {
  if (establishment.plan !== 'Partner') return 'free';
  if (!establishment.planExpiresAt) return 'partner';
  if (establishment.planExpiresAt < today) return 'expired';
  return daysBetween(today, establishment.planExpiresAt) <= PLAN_ALERT_DAYS ? 'expiring' : 'partner';
};

export const isPartner = (state: PlanState) => state === 'partner' || state === 'expiring';

export const renewalBase = (establishment: Planned, today: string) =>
  establishment.plan === 'Partner' && establishment.planExpiresAt && establishment.planExpiresAt > today ? establishment.planExpiresAt : today;

export const trialEnd = (today: string) => addDays(today, TRIAL_DAYS);

export const RENEWAL_PICKS = [
  { label: '+1 month', months: 1 },
  { label: '+3 months', months: 3 },
  { label: '+1 year', months: 12 }
] as const;

export const PLAN_FILTERS = [
  { value: 'partner', label: 'Partner' },
  { value: 'free', label: 'Free' },
  { value: 'expiring', label: `Expiring in ${PLAN_ALERT_DAYS} days` },
  { value: 'expired', label: 'Expired' }
] as const;

export const matchesPlanFilter = (filter: string, state: PlanState) => {
  if (!filter) return true;
  if (filter === 'partner') return isPartner(state);
  if (filter === 'free') return !isPartner(state);
  return filter === state;
};

export const planDueList = (establishments: Establishment[], today: string) =>
  establishments
    .filter(e => {
      const state = planState(e, today);
      if (state === 'expiring') return true;
      return state === 'expired' && daysBetween(e.planExpiresAt!, today) <= BILLING_LOOKBACK_DAYS;
    })
    .sort((a, b) => a.planExpiresAt!.localeCompare(b.planExpiresAt!));
