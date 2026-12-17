import type { CheckoutSessionSummary } from './dal/api';

export const PAYMENTS_PATH = '/dashboard/profile/payments';

export function isCheckoutSessionId(value: unknown): value is string {
  return typeof value === 'string' && /^cs_[A-Za-z0-9_]{1,250}$/.test(value);
}

export function checkoutReturn(success: unknown, sessionId: unknown) {
  if (success === 'false') return { kind: 'cancelled' } as const;
  if (success !== 'true') return null;
  return isCheckoutSessionId(sessionId)
    ? ({ kind: 'verify', sessionId } as const)
    : ({ kind: 'missing' } as const);
}

export function checkoutStatus(summary: CheckoutSessionSummary) {
  if (summary.status === 'expired') return 'expired';
  if (summary.status === 'open') return 'pending';
  if (summary.status !== 'complete') return 'unknown';
  if (summary.paymentStatus === 'unpaid') return 'pending';
  if (summary.isTrial) {
    return summary.mode === 'subscription' &&
      summary.paymentStatus === 'no_payment_required' &&
      summary.amountTotal === 0
      ? 'trial'
      : 'unknown';
  }
  if (summary.paymentStatus !== 'paid') return 'unknown';
  if (summary.mode === 'payment') return 'tokens';
  if (summary.mode === 'subscription') return 'subscription';
  return 'unknown';
}
