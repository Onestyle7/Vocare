import type { Metadata } from 'next';

import { safeCallbackPath } from '@/features/auth/session-marker';

import { SignInFrom } from '../../../features/auth/components/SignInForm';

export const metadata: Metadata = { title: { absolute: 'Zaloguj się · Vocare' } };

export default async function SignIn({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string; callbackUrl?: string }>;
}) {
  const { reason, callbackUrl } = await searchParams;
  return (
    <>
      <SignInFrom reason={reason} callbackUrl={safeCallbackPath(callbackUrl)} />
    </>
  );
}
