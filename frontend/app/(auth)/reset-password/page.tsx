import type { Metadata } from 'next';
import { cookies } from 'next/headers';

import { ForgotPasswordForm } from '@/features/auth/components/ForgotPasswordForm';
import { ResetPasswordForm } from '@/features/auth/components/ResetPasswordForm';
import { validateResetPassword } from '@/features/auth/dal/queries';
import { parseResetPasswordLink, RESET_PASSWORD_COOKIE } from '@/features/auth/reset-password-link';

export const metadata: Metadata = { title: { absolute: 'Ustaw nowe hasło · Vocare' } };

export default async function ResetPasswordPage() {
  const link = parseResetPasswordLink((await cookies()).get(RESET_PASSWORD_COOKIE)?.value);
  if (!link) return <ForgotPasswordForm reason="invalid-link" />;

  const [error] = await validateResetPassword(link);
  if (error) {
    return (
      <ForgotPasswordForm
        reason={error.type === 'GenericApiError' ? 'unavailable' : 'invalid-link'}
      />
    );
  }

  return <ResetPasswordForm email={link.email} />;
}
