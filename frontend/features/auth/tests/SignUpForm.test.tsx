import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { RegistrationEmailProvider } from '../components/RegistrationEmailProvider';
import { SignInFrom } from '../components/SignInForm';
import { SignUpForm } from '../components/SignUpForm';

const mocks = vi.hoisted(() => ({ register: vi.fn(), push: vi.fn() }));
vi.mock('@/features/auth/dal/commands', () => ({
  register: mocks.register,
  signIn: vi.fn(),
  OAuthSignIn: vi.fn(),
}));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: mocks.push }) }));
vi.mock('@/lib/utils/tracking', () => ({ trackEvent: vi.fn() }));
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
    vi.clearAllMocks();
  });

  it('should offer sign-in above the form, keeping callbackUrl, when sent from a protected page', () => {
    render(<SignUpForm callbackUrl="/dashboard/cv" />);

    const signInLinks = screen.getAllByRole('link', { name: 'Zaloguj się' });
    expect(signInLinks).toHaveLength(1);
    for (const link of signInLinks) {
      expect(link.getAttribute('href')).toBe('/sign-in?callbackUrl=%2Fdashboard%2Fcv');
    }
  });

  it('keeps one sign-in link on a direct visit', () => {
    render(<SignUpForm />);

    const signInLinks = screen.getAllByRole('link', { name: 'Zaloguj się' });
    expect(signInLinks).toHaveLength(1);
    expect(signInLinks[0].getAttribute('href')).toBe('/sign-in');
  });

  it('presents required and optional decisions separately before submitting', () => {
    render(<SignUpForm />);
    const [terms, marketing] = screen.getAllByRole('checkbox');
    const submit = screen.getByRole('button', { name: 'Utwórz konto' });
    expect(terms.getAttribute('aria-required')).toBe('true');
    expect(marketing.getAttribute('aria-checked')).toBe('false');
    expect(screen.getByRole('checkbox', { name: /Opcjonalnie/ })).toBe(marketing);
    expect(screen.getByText('Opcjonalnie.')).toBeTruthy();
    expect(
      terms.compareDocumentPosition(marketing) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(
      marketing.compareDocumentPosition(submit) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(screen.getByLabelText('Adres e-mail').getAttribute('type')).toBe('email');
    expect(screen.getByLabelText('Hasło').getAttribute('autocomplete')).toBe('new-password');
    expect(screen.getByText(/Użyj co najmniej 6 znaków/)).toBeTruthy();
  });

  it('explains invalid fields in Polish before calling registration', async () => {
    render(<SignUpForm />);
    fireEvent.click(screen.getByRole('button', { name: 'Utwórz konto' }));
    expect(await screen.findByText(/Wpisz imię i nazwisko/)).toBeTruthy();
    expect(screen.getByText('Wpisz poprawny adres e-mail')).toBeTruthy();
    expect(screen.getByText('Akceptacja regulaminu jest wymagana')).toBeTruthy();
    expect(mocks.register).not.toHaveBeenCalled();
  });

  it('passes only the email once to the login form without putting credentials in the URL', async () => {
    mocks.register.mockResolvedValueOnce([null, { welcomeBonus: null, consentDiscount: null }]);
    const registration = (
      <RegistrationEmailProvider>
        <SignUpForm callbackUrl="/dashboard/resume?create=1" />
      </RegistrationEmailProvider>
    );
    const login = (
      <RegistrationEmailProvider>
        <SignInFrom />
      </RegistrationEmailProvider>
    );
    const { rerender } = render(registration);
    for (const [label, value] of [
      ['Imię i nazwisko', 'Ala Testowa'],
      ['Adres e-mail', 'ala@example.test'],
      ['Hasło', 'Test123!x'],
      ['Potwierdź hasło', 'Test123!x'],
    ])
      fireEvent.change(screen.getByLabelText(label), { target: { value } });
    fireEvent.click(screen.getByRole('checkbox', { name: /Akceptuję/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Utwórz konto' }));
    await waitFor(() =>
      expect(mocks.push).toHaveBeenCalledWith(
        '/sign-in?callbackUrl=%2Fdashboard%2Fresume%3Fcreate%3D1'
      )
    );
    expect(mocks.register).toHaveBeenCalledWith(
      expect.objectContaining({ acceptMarketingConsent: false, acceptTermsAndConditions: true })
    );
    rerender(login);
    expect(screen.getByText(/Konto utworzone/)).toBeTruthy();
    expect(screen.getByDisplayValue('ala@example.test')).toBe(
      screen.getByLabelText('Adres e-mail')
    );
    expect((screen.getByLabelText('Hasło') as HTMLInputElement).value).toBe('');
    rerender(registration);
    rerender(login);
    expect((screen.getByLabelText('Adres e-mail') as HTMLInputElement).value).toBe('');
    expect(screen.queryByText(/Konto utworzone/)).toBeNull();
  });
});
