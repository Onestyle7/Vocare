import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { SignUpForm } from '../components/SignUpForm';

vi.mock('@/features/auth/dal/commands', () => ({ register: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

// Radix Checkbox measures itself; jsdom has no ResizeObserver
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

describe('SignUpForm', () => {
  afterEach(() => {
    cleanup();
  });

  it('should offer sign-in above the form, keeping callbackUrl, when sent from a protected page', () => {
    render(<SignUpForm callbackUrl="/dashboard/cv" />);

    const signInLinks = screen.getAllByRole('link', { name: 'Zaloguj się' });
    expect(signInLinks).toHaveLength(2);
    for (const link of signInLinks) {
      expect(link.getAttribute('href')).toBe('/sign-in?callbackUrl=%2Fdashboard%2Fcv');
    }
  });

  it('should show only the sign-in link below the form on a direct visit', () => {
    render(<SignUpForm />);

    const signInLinks = screen.getAllByRole('link', { name: 'Zaloguj się' });
    expect(signInLinks).toHaveLength(1);
    expect(signInLinks[0].getAttribute('href')).toBe('/sign-in');
  });
});
