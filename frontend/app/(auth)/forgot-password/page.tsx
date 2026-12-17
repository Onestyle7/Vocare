import type { Metadata } from 'next';

import { ForgotPasswordForm } from '../../../features/auth/components/ForgotPasswordForm';

export const metadata: Metadata = { title: { absolute: 'Odzyskaj dostęp · Vocare' } };

export default function ForgotPasswordPage() {
  return (
    <>
      <ForgotPasswordForm />
    </>
  );
}
