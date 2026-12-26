import { SUPPORT } from '../constants/support';
import { Establishment } from '../types';
import { daysBetween, formatFullDate, todayInIndia } from './date';

export const LIVE_FEATURE = 'live_status';

export const ANALYTICS_FEATURE = 'analytics';

export const RENEW_WARNING_DAYS = 14;

export type PlanState = 'free' | 'active' | 'expiring' | 'expired';

export interface PlanSummary {
  state: PlanState;
  name: string;
  detail: string;
}

export const hasLiveFeature = (place?: Establishment | null) => Boolean(place?.features?.includes(LIVE_FEATURE));

export const isAnalyticsLocked = (place?: Establishment | null) => Boolean(place?.features && !place.features.includes(ANALYTICS_FEATURE));

export const isPlanExpired = (place?: Establishment | null) => place?.plan === 'Partner' && place.activePlan === 'Free';

export const planSummary = (place: Establishment, today = todayInIndia()): PlanSummary => {
  const expiresAt = place.planExpiresAt ?? null;
  if (isPlanExpired(place)) {
    return {
      state: 'expired',
      name: 'Partner plan expired',
      detail: expiresAt ? `Expired on ${formatFullDate(expiresAt)}. Live status and full insights are off until the plan is renewed.` : 'Live status and full insights are off until the plan is renewed.',
    };
  }
  if (place.activePlan === 'Partner') {
    if (!expiresAt) return { state: 'active', name: 'Partner plan', detail: 'Live status and full insights are on for this place.' };
    const left = daysBetween(today, expiresAt);
    return {
      state: left <= RENEW_WARNING_DAYS ? 'expiring' : 'active',
      name: 'Partner plan',
      detail:
        left <= RENEW_WARNING_DAYS
          ? `Expires on ${formatFullDate(expiresAt)}${left === 0 ? ' (today)' : ` (in ${left} ${left === 1 ? 'day' : 'days'})`}. Renew to keep live status and insights on.`
          : `Active until ${formatFullDate(expiresAt)}.`,
    };
  }
  return {
    state: 'free',
    name: 'Free plan',
    detail: 'Your listing, doctors and timings are free. Live status and full insights come with the Partner plan.',
  };
};

export const upgradeContact = (placeName?: string) => {
  const message = `Hello DocTimings, I would like the Partner plan${placeName ? ` for ${placeName}` : ''}.`;
  if (SUPPORT.whatsapp) {
    return { label: 'Ask on WhatsApp', href: `https://wa.me/${SUPPORT.whatsapp.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(message)}` };
  }
  if (SUPPORT.phone) return { label: 'Call DocTimings', href: `tel:${SUPPORT.phone.replace(/\s+/g, '')}` };
  if (SUPPORT.email) {
    return {
      label: 'Email DocTimings',
      href: `mailto:${SUPPORT.email}?subject=${encodeURIComponent('DocTimings Partner plan')}&body=${encodeURIComponent(message)}`,
    };
  }
  return null;
};
