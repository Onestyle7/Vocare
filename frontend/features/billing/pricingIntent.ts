import type { BillingPeriod } from './constants';

export type PricingIntent = { plan: 'tokens' } | { plan: 'premium'; period: BillingPeriod };

export function readPricingIntent(search: URLSearchParams): PricingIntent | null {
  const plans = search.getAll('plan');
  const periods = search.getAll('period');
  if (plans.length !== 1) return null;
  if (plans[0] === 'tokens' && !periods.length) return { plan: 'tokens' };
  if (plans[0] !== 'premium' || periods.length !== 1) return null;
  const period = periods[0];
  return period === 'monthly' || period === 'quarterly' ? { plan: 'premium', period } : null;
}

// Prices, trial eligibility and Stripe IDs always come from the app and current account.
export function pricingPath(intent: PricingIntent | null) {
  if (!intent) return '/pricing';
  return intent.plan === 'tokens'
    ? '/pricing?plan=tokens'
    : `/pricing?plan=premium&period=${intent.period}`;
}
