import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { checkoutReturn, checkoutStatus } from '../checkoutReturn';
import { CheckoutReturnNotice } from '../components/CheckoutReturnNotice';
import type { CheckoutSessionSummary } from '../dal/api';

const mocks = vi.hoisted(() => ({
  verifyCheckoutCommand: vi.fn(),
  refreshBillingAccessCommand: vi.fn(),
  trackCheckoutCompleted: vi.fn(),
}));
vi.mock('../dal/commands', () => mocks);
vi.mock('../checkoutTracking', () => mocks);
vi.mock('../components/SubscriptionTokenProvider', () => ({
  useTokenBalanceContext: () => ({ hasActiveSubscription: false }),
}));

const summary: CheckoutSessionSummary = {
  sessionId: 'cs_test_tokens',
  status: 'complete',
  paymentStatus: 'paid',
  mode: 'payment',
  isTrial: false,
  amountTotal: 14.25,
  currency: 'PLN',
  priceId: 'price_test_tokens',
  packageName: 'Pakiet 500 tokenów',
};
const verify = { kind: 'verify', sessionId: summary.sessionId } as const;
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.resetAllMocks();
});

describe('Checkout return', () => {
  it.each([undefined, 'invalid', ['cs_test_a', 'cs_test_b']])(
    'never infers payment from a success flag alone (%#)',
    (id) => {
      const intent = checkoutReturn('true', id)!;
      render(<CheckoutReturnNotice intent={intent} />);
      expect(screen.getByText('Brakuje identyfikatora płatności')).toBeTruthy();
      expect(mocks.verifyCheckoutCommand).not.toHaveBeenCalled();
      expect(mocks.trackCheckoutCompleted).not.toHaveBeenCalled();
    }
  );

  it.each([
    [{ status: 'expired' }, 'expired'],
    [{ status: 'open' }, 'pending'],
    [{ paymentStatus: 'unpaid' }, 'pending'],
    [{ mode: 'unknown' }, 'unknown'],
    [{ isTrial: true }, 'unknown'],
    [
      { mode: 'subscription', isTrial: true, amountTotal: 0, paymentStatus: 'no_payment_required' },
      'trial',
    ],
    [{ mode: 'subscription' }, 'subscription'],
    [{}, 'tokens'],
  ] as const)('uses the verified transaction, example %#', (change, expected) => {
    expect(checkoutStatus({ ...summary, ...change })).toBe(expected);
  });

  it('only reports a confirmed purchase, showing the amount in major units and refreshing access separately', async () => {
    mocks.verifyCheckoutCommand.mockResolvedValueOnce([null, { status: 'tokens', summary }]);
    render(<CheckoutReturnNotice intent={verify} />);
    expect(screen.getByText('Sprawdzamy płatność…')).toBeTruthy();
    expect(await screen.findByText(/14,25\s+zł/)).toBeTruthy();
    expect(mocks.trackCheckoutCompleted).toHaveBeenCalledWith(summary);
    fireEvent.click(screen.getByRole('button', { name: 'Odśwież dane konta' }));
    await waitFor(() => expect(mocks.refreshBillingAccessCommand).toHaveBeenCalledOnce());
    expect(mocks.verifyCheckoutCommand).toHaveBeenCalledOnce();
    expect(mocks.trackCheckoutCompleted).toHaveBeenCalledOnce();
  });

  it('bounds pending retries and offers a manual check without tracking a purchase', async () => {
    vi.useFakeTimers();
    mocks.verifyCheckoutCommand.mockResolvedValue([null, { status: 'pending', summary: null }]);
    await act(async () => {
      render(<CheckoutReturnNotice intent={verify} />);
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(20000);
    });
    expect(mocks.verifyCheckoutCommand).toHaveBeenCalledTimes(3);
    expect(screen.getByRole('button', { name: 'Sprawdź ponownie' })).toBeTruthy();
    expect(mocks.trackCheckoutCompleted).not.toHaveBeenCalled();
  });

  it('does not present a missing or foreign session as a purchase', async () => {
    mocks.verifyCheckoutCommand.mockResolvedValue([{ type: 'CheckoutSessionNotFound' }, null]);
    render(<CheckoutReturnNotice intent={verify} />);
    expect(await screen.findByText(/Nie znaleźliśmy tej płatności/)).toBeTruthy();
    expect(mocks.trackCheckoutCompleted).not.toHaveBeenCalled();
  });
});
