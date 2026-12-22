import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { PricingFaq } from '@/features/billing/components/PricingFaq';

vi.mock('@/lib/env/client', () => ({
  default: {
    NEXT_PUBLIC_PERSONAL_PRICE_ID: 'price_test_500_tokens',
    NEXT_PUBLIC_GROWTH_PRICE_ID: 'price_test_premium_monthly',
    NEXT_PUBLIC_GROWTH_QUARTERLY_PRICE_ID: 'price_test_premium_quarterly',
  },
}));

describe('PricingFaq', () => {
  afterEach(cleanup);

  it('lists every question as a collapsed heading button', () => {
    render(<PricingFaq />);

    const triggers = screen.getAllByRole('button');
    expect(triggers).toHaveLength(7);
    for (const trigger of triggers) {
      expect(trigger.getAttribute('aria-expanded')).toBe('false');
      expect(trigger.closest('h3')).not.toBeNull();
    }
  });

  it('opens an answer when its question is clicked', async () => {
    render(<PricingFaq />);

    const trigger = screen.getByRole('button', { name: 'Co się dzieje, gdy tokeny się skończą?' });
    fireEvent.click(trigger);

    await waitFor(() => expect(trigger.getAttribute('aria-expanded')).toBe('true'));
    expect(
      screen.getByRole('region', { name: 'Co się dzieje, gdy tokeny się skończą?' })
    ).toBeTruthy();
    expect(screen.getByText(/Funkcje AI są niedostępne/)).toBeTruthy();
  });
});
