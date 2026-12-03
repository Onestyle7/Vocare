import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { SignInFrom } from '../components/SignInForm';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock('@/features/auth/dal/commands', () => ({ OAuthSignIn: vi.fn(), signIn: vi.fn() }));

describe('SignInForm', () => {
  afterEach(() => {
    cleanup();
  });

  it('keeps the return path on the create-account link', () => {
    render(<SignInFrom callbackUrl="/pricing" />);

    expect(screen.getByRole('link', { name: 'Utwórz konto' }).getAttribute('href')).toBe(
      '/sign-up?callbackUrl=%2Fpricing'
    );
  });

  it('links to plain registration without a return path', () => {
    render(<SignInFrom />);

    expect(screen.getByRole('link', { name: 'Utwórz konto' }).getAttribute('href')).toBe(
      '/sign-up'
    );
  });
});
