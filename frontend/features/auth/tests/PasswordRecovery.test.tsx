import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ForgotPasswordForm } from '../components/ForgotPasswordForm';
import { ResetPasswordForm } from '../components/ResetPasswordForm';

const mocks = vi.hoisted(() => ({
  forgotPassword: vi.fn(),
  resetPassword: vi.fn(),
}));
vi.mock('../dal/commands', () => mocks);
vi.mock('next/navigation', () => ({ unstable_rethrow: vi.fn() }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const fill = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const email = 'test@example.com';

function submitPassword() {
  render(<ResetPasswordForm email={email} />);
  fill('Nowe hasło', 'Nowe-haslo1');
  fill('Powtórz nowe hasło', 'Nowe-haslo1');
  click('Zapisz nowe hasło');
}

describe('password recovery', () => {
  it('lets the user replace a broken link without disclosing whether the email exists', async () => {
    mocks.forgotPassword.mockResolvedValueOnce([null, undefined]);
    render(<ForgotPasswordForm reason="invalid-link" />);
    fill('Adres e-mail', email);
    click('Wyślij nowy link');
    await screen.findByText(/Jeśli istnieje konto/);
    expect(mocks.forgotPassword).toHaveBeenCalledWith({ email });
    await waitFor(() => expect(document.activeElement).toBe(screen.getByText('Sprawdź pocztę')));
    expect(
      (await screen.findByRole('button', { name: /Wyślij ponownie za/ })).hasAttribute('disabled')
    ).toBe(true);
    click('Zmień adres e-mail');
    expect((screen.getByLabelText('Adres e-mail') as HTMLInputElement).value).toBe(email);
  });
  it('can retry validation after an outage without requesting another email', () => {
    render(<ForgotPasswordForm reason="unavailable" />);
    expect(screen.getByRole('link', { name: 'Sprawdź link ponownie' }).getAttribute('href')).toBe(
      '/reset-password'
    );
    expect(mocks.forgotPassword).not.toHaveBeenCalled();
  });
  it.each(['InvalidResetToken', 'ExpiredResetToken'])(
    'offers a replacement on %s at submit',
    async (type) => {
      mocks.resetPassword.mockResolvedValueOnce([{ type }]);
      submitPassword();
      await screen.findByRole('heading', { name: 'Poproś o nowy link' });
      expect(screen.queryByLabelText('Nowe hasło')).toBeNull();
    }
  );
  it('keeps weak password feedback on the field', async () => {
    mocks.resetPassword.mockResolvedValueOnce([{ type: 'WeakPassword' }]);
    submitPassword();
    await screen.findByText(/Wybierz inne hasło/);
    expect(screen.getByLabelText('Nowe hasło').getAttribute('aria-invalid')).toBe('true');
  });
  it('allows retry without displaying a raw backend error', async () => {
    mocks.resetPassword
      .mockResolvedValueOnce([{ type: 'GenericApiError', message: 'internal details' }])
      .mockResolvedValueOnce([null]);
    submitPassword();
    await screen.findByText(/Nie udało się zmienić hasła/);
    expect(screen.queryByText(/internal details/)).toBeNull();
    fireEvent.click(await screen.findByRole('button', { name: 'Zapisz nowe hasło' }));
    await waitFor(() => expect(mocks.resetPassword).toHaveBeenCalledTimes(2));
  });
});
