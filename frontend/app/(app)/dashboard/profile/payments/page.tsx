import type { Metadata } from 'next';
import { Suspense } from 'react';

import { forceLoginRedirect } from '@/features/auth/utils/login-redirect';
import { checkoutReturn } from '@/features/billing/checkoutReturn';
import { CheckoutReturnNotice } from '@/features/billing/components/CheckoutReturnNotice';
import PaymentsDashboardClient from '@/features/billing/components/PaymentsDashboardClient';
import {
  getPaymentHistoryQuery,
  getSubscriptionDetailsQuery,
} from '@/features/billing/dal/queries';
import { getMarketingConsentQuery } from '@/features/marketing/dal/queries';

export const metadata: Metadata = { title: { absolute: 'Płatności · Vocare' } };

async function PaymentDetails() {
  const [
    [paymentError, paymentsData],
    [consentError, consentData],
    [detailsError, subscriptionDetails],
  ] = await Promise.all([
    getPaymentHistoryQuery(50),
    getMarketingConsentQuery(),
    getSubscriptionDetailsQuery(),
  ]);
  if ([paymentError, consentError, detailsError].some((error) => error?.type === 'Unauthorized')) {
    await forceLoginRedirect();
  }

  return (
    <PaymentsDashboardClient
      initialPayments={paymentsData?.payments ?? null}
      initialMarketingConsent={consentData?.hasConsent ?? null}
      trial={subscriptionDetails?.trial ?? null}
    />
  );
}

export default async function PaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ success?: string | string[]; session_id?: string | string[] }>;
}) {
  const { success, session_id: sessionId } = await searchParams;
  const intent = checkoutReturn(success, sessionId);
  return (
    <>
      {intent && (
        <CheckoutReturnNotice
          key={intent.kind === 'verify' ? intent.sessionId : intent.kind}
          intent={intent}
        />
      )}
      <Suspense
        fallback={
          <p role="status" className="p-6">
            Wczytujemy dane konta…
          </p>
        }
      >
        <PaymentDetails />
      </Suspense>
    </>
  );
}
