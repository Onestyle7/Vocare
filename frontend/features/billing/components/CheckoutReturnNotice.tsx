'use client';

import { CircleCheck, Info, LoaderCircle } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState, useTransition } from 'react';

import { Button } from '@/components/ui/button';

import { type checkoutReturn, type checkoutStatus, PAYMENTS_PATH } from '../checkoutReturn';
import { trackCheckoutCompleted } from '../checkoutTracking';
import type { CheckoutSessionSummary } from '../dal/api';
import { refreshBillingAccessCommand, verifyCheckoutCommand } from '../dal/commands';
import { useTokenBalanceContext } from './SubscriptionTokenProvider';

type Intent = NonNullable<ReturnType<typeof checkoutReturn>>;
type Status =
  | ReturnType<typeof checkoutStatus>
  | 'checking'
  | 'missing'
  | 'cancelled'
  | 'error'
  | 'unavailable';
const titles: Record<Status, string> = {
  checking: 'Sprawdzamy płatność…',
  cancelled: 'Powrót bez potwierdzenia płatności',
  missing: 'Brakuje identyfikatora płatności',
  unavailable: 'Nie znaleźliśmy tej płatności na Twoim koncie',
  expired: 'Sesja płatności wygasła',
  error: 'Nie udało się sprawdzić płatności',
  unknown: 'Nie udało się potwierdzić wyniku płatności',
  pending: 'Czekamy na potwierdzenie płatności',
  trial: 'Potwierdzono rozpoczęcie okresu próbnego',
  tokens: 'Potwierdzono zakup pakietu tokenów',
  subscription: 'Potwierdzono opłacenie subskrypcji',
};

function paymentDescription(status: Status, summary: CheckoutSessionSummary | null) {
  if (summary) {
    // Stripe session summaries use major currency units, unlike history entries.
    const amount = new Intl.NumberFormat('pl-PL', {
      style: 'currency',
      currency: summary.currency,
    }).format(summary.amountTotal);
    const purchase = [summary.packageName, amount].filter(Boolean).join(' · ');
    return `${purchase}. Aktualizacja ${status === 'tokens' ? 'salda tokenów' : 'dostępu do planu'} może chwilę potrwać.`;
  }
  if (status === 'checking') return 'Pobieramy status transakcji dla Twojego konta.';
  if (status === 'pending')
    return 'Rozliczenie może potrwać kilka minut. Nie ponawiaj zakupu w tym czasie.';
  if (status === 'error' || status === 'unknown')
    return 'Sprawdź status ponownie przed kolejną próbą zakupu.';
  return 'Sprawdź historię transakcji na swoim koncie przed kolejną próbą zakupu.';
}

export function CheckoutReturnNotice({ intent }: { intent: Intent }) {
  const sessionId = intent.kind === 'verify' ? intent.sessionId : null;
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<Status>(intent.kind === 'verify' ? 'checking' : intent.kind);
  const [summary, setSummary] = useState<CheckoutSessionSummary | null>(null);
  const { hasActiveSubscription } = useTokenBalanceContext();
  const [refreshing, startRefresh] = useTransition();
  const [refreshFailed, setRefreshFailed] = useState(false);
  const refreshAccess = useCallback(() => {
    startRefresh(async () => {
      try {
        await refreshBillingAccessCommand();
        setRefreshFailed(false);
      } catch {
        setRefreshFailed(true);
      }
    });
  }, []);

  // The account update can arrive after checkout. Refresh the account independently of Stripe.
  useEffect(() => {
    if (!summary || (summary.mode === 'subscription' && hasActiveSubscription)) return;
    const timer = setTimeout(refreshAccess, 4000);
    return () => clearTimeout(timer);
  }, [hasActiveSubscription, refreshAccess, summary]);

  useEffect(() => {
    if (summary) trackCheckoutCompleted(summary);
  }, [summary]);

  useEffect(() => {
    if (!sessionId) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    async function verify(id: string, remaining: number) {
      try {
        const [error, result] = await verifyCheckoutCommand(id);
        if (!active) return;
        if (error) {
          setStatus(error.type === 'CheckoutSessionNotFound' ? 'unavailable' : 'error');
          return;
        }
        setStatus(result.status);
        if (result.summary) {
          setSummary(result.summary);
        } else if (result.status === 'pending' && remaining > 0) {
          timer = setTimeout(() => verify(id, remaining - 1), 4000);
        }
      } catch {
        if (active) setStatus('error');
      }
    }
    void verify(sessionId, 2);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [sessionId, attempt]);

  const checking = status === 'checking';
  const Icon = checking ? LoaderCircle : summary ? CircleCheck : Info;
  const canRetry = sessionId && !checking && status !== 'expired' && status !== 'unavailable';
  return (
    <section className="font-poppins mx-auto max-w-5xl px-4 pt-6 sm:px-6 lg:px-8">
      <div className="bg-card text-card-foreground flex flex-wrap items-center gap-4 rounded-2xl border p-5">
        <div role="status" className="flex min-w-0 flex-1 basis-64 gap-3">
          <Icon
            aria-hidden
            className={`mt-0.5 size-5 shrink-0 text-violet-700 dark:text-violet-300 ${checking ? 'animate-spin motion-reduce:animate-none' : ''}`}
          />
          <div className="min-w-0 wrap-anywhere">
            <h2 className="font-semibold">{titles[status]}</h2>
            <p className="text-foreground/80 mt-1 text-sm leading-relaxed">
              {paymentDescription(status, summary)}
            </p>
            {refreshFailed && (
              <p className="mt-1 text-sm">
                Nie udało się odświeżyć konta. Spróbuj ponownie za chwilę.
              </p>
            )}
          </div>
        </div>
        {canRetry && (
          <Button
            variant="outline"
            className="min-h-11"
            disabled={refreshing}
            onClick={() => {
              if (summary) return refreshAccess();
              setStatus('checking');
              setAttempt((number) => number + 1);
            }}
          >
            {refreshing ? 'Odświeżam…' : summary ? 'Odśwież dane konta' : 'Sprawdź ponownie'}
          </Button>
        )}
        {!checking && (
          <Link
            replace
            href={PAYMENTS_PATH}
            className="inline-flex min-h-11 items-center text-sm underline underline-offset-4"
          >
            Zamknij
          </Link>
        )}
      </div>
    </section>
  );
}
