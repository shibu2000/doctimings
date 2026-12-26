import type * as schema from '../db/schema.js';
import { istNow } from './time.js';

export const PLANS = ['Free', 'Partner'] as const;

export type Plan = (typeof PLANS)[number];

export const FEATURES = ['live_status', 'analytics'] as const;

export type Feature = (typeof FEATURES)[number];

const PLAN_FEATURES: Record<Plan, readonly Feature[]> = {
  Free: [],
  Partner: ['live_status', 'analytics']
};

type Planned = Pick<typeof schema.establishments.$inferSelect, 'plan' | 'planExpiresAt'>;

export const activePlan = (establishment: Planned, today = istNow().date): Plan => {
  const plan = (PLANS as readonly string[]).includes(establishment.plan) ? (establishment.plan as Plan) : 'Free';
  return plan !== 'Free' && establishment.planExpiresAt && establishment.planExpiresAt < today ? 'Free' : plan;
};

export const featuresOf = (establishment: Planned, today?: string) => PLAN_FEATURES[activePlan(establishment, today)];

export const hasFeature = (establishment: Planned, feature: Feature, today?: string) =>
  featuresOf(establishment, today).includes(feature);

export const withPlan = <T extends Planned>(establishment: T) => ({
  ...establishment,
  activePlan: activePlan(establishment),
  features: featuresOf(establishment)
});
