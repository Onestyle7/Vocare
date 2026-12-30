'use client';

import { ChevronRight, X } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';

import { Button } from '@/components/ui/button';
import { cn, getCookie } from '@/lib/utils';
import { COOKIE_CONSENT_KEY } from '@/lib/utils/consent';
import { trackEvent } from '@/lib/utils/tracking';

import { pricingPlans } from '../constants';
import { isSnoozed, nextSnooze, parseSnooze, TRIAL_OFFER_SNOOZE_KEY } from '../trialOfferSnooze';
import type { SubscriptionStatuses } from '../types';

export const TRIAL_OFFER_DELAY_MS = 20_000;

const SNOOZE_EVENT = 'vocare-trial-offer-snooze';

const readSnooze = () => {
  try {
    return parseSnooze(window.localStorage.getItem(TRIAL_OFFER_SNOOZE_KEY));
  } catch {
    // Storage blocked (private mode): the offer is never snoozed across page loads.
    return null;
  }
};

const subscribeToSnooze = (onChange: () => void) => {
  window.addEventListener(SNOOZE_EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(SNOOZE_EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
};

/** Snooze state shared across tabs. Hidden during SSR so the banner never flashes. */
function useTrialOfferSnooze() {
  const snoozed = useSyncExternalStore(
    subscribeToSnooze,
    () => isSnoozed(readSnooze(), Date.now()),
    () => true
  );
  // Blocked storage: keep the dismissal for this page view.
  const [dismissedNow, setDismissedNow] = useState(false);

  const snooze = useCallback(() => {
    setDismissedNow(true);
    try {
      window.localStorage.setItem(
        TRIAL_OFFER_SNOOZE_KEY,
        JSON.stringify(nextSnooze(readSnooze(), Date.now()))
      );
    } catch {
      // Storage blocked: hidden for this page view only.
    }
    window.dispatchEvent(new Event(SNOOZE_EVENT));
  }, []);

  return [snoozed || dismissedNow, snooze] as const;
}

/** True once the delay has passed and the cookie banner (same bottom edge) is answered. */
function useDelayElapsed(delayMs: number, enabled: boolean) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!enabled || ready) return;

    let delayPassed = false;
    const check = () => {
      if (delayPassed && getCookie(COOKIE_CONSENT_KEY)) setReady(true);
    };
    const timer = window.setTimeout(() => {
      delayPassed = true;
      check();
    }, delayMs);
    // Answering the cookie banner is a click.
    window.addEventListener('click', check);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('click', check);
    };
  }, [delayMs, enabled, ready]);

  return ready;
}

// Full-screen editors with their own controls on the bottom edge. A banner sliding in there,
// mid-task, puts its CTA where the user was about to tap ("Pobierz" in the mobile CV editor).
const EDITOR_PATH_PREFIXES = ['/resume/', '/roadmap/'];
// The profile form floats its save bar there. Exact match: its subpages have no such bar.
const PROFILE_PATH = '/dashboard/profile';
// Floats a centred "Wygeneruj nową rekomendację" button there, so the card sits above it.
const ASSISTANT_PATH = '/dashboard/assistant';

const isEditorPath = (pathname: string | null) =>
  pathname !== null &&
  (pathname === PROFILE_PATH || EDITOR_PATH_PREFIXES.some((prefix) => pathname.startsWith(prefix)));

const BUTTON_FOCUS_CLASS =
  'focus-visible:ring-2 focus-visible:ring-[#6466E6] focus-visible:ring-offset-2 focus-visible:ring-offset-card dark:focus-visible:ring-dashboard-primary dark:focus-visible:ring-offset-dashboard-accent';

const premiumPlan = pricingPlans.find((plan) => plan.type === 'subscription');

/**
 * Invites a signed-in user without a subscription to start the Premium trial. Appears
 * a while after entering the app; every dismissal (or click) snoozes it for longer.
 */
export function TrialOfferBanner({
  trialDays,
  subscriptionStatus,
  delayMs = TRIAL_OFFER_DELAY_MS,
}: {
  // null = not eligible (trial disabled or the account already had a subscription)
  trialDays: number | null;
  subscriptionStatus: SubscriptionStatuses;
  delayMs?: number;
}) {
  const eligible = subscriptionStatus === 'None' && trialDays !== null && trialDays > 0;
  const [snoozed, snooze] = useTrialOfferSnooze();
  const ready = useDelayElapsed(delayMs, eligible && !snoozed);
  const pathname = usePathname();
  const onEditorPage = isEditorPath(pathname);
  const visible = eligible && ready && !snoozed && !onEditorPage;
  const viewTracked = useRef(false);

  useEffect(() => {
    if (!visible || viewTracked.current) return;
    viewTracked.current = true;
    trackEvent('TrialOfferView');
  }, [visible]);

  if (!eligible || snoozed || onEditorPage) return null;

  const dismiss = () => {
    trackEvent('TrialOfferDismiss');
    snooze();
  };

  const priceAfterTrial = premiumPlan
    ? `${premiumPlan.price} zł${premiumPlan.priceLabel.replace('/ ', '/')}`
    : null;

  return (
    <aside
      aria-label="Oferta okresu próbnego Premium"
      aria-hidden={!visible}
      inert={!visible}
      className={cn(
        'font-poppins bg-card text-card-foreground dark:bg-dashboard-accent fixed inset-x-4 z-40 rounded-xl border p-4 transition duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none sm:left-auto sm:w-104 dark:border-white/15',
        pathname === ASSISTANT_PATH ? 'bottom-20' : 'bottom-4',
        visible ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-4 opacity-0'
      )}
    >
      <div className="flex gap-3">
        <Image
          src="/metadata/app-icon-192.png"
          alt=""
          width={40}
          height={40}
          className="size-10 shrink-0 rounded-full max-[359px]:hidden"
        />
        <div className="min-w-0 flex-1">
          <h2 className="flex items-center gap-2 pr-8 text-base leading-snug">
            <span className="font-semibold">Premium</span>
            <span aria-hidden className="bg-border h-4 w-px dark:bg-white/20" />
            <span className="text-muted-foreground">{trialDays} dni za darmo</span>
          </h2>
          <p className="text-muted-foreground mt-1 text-sm">
            Nielimitowane rekomendacje kariery, analizy rynku i dopasowanie CV do ofert pracy.
          </p>
          {priceAfterTrial && (
            <p className="text-muted-foreground mt-2 text-sm">
              <span className="text-card-foreground">
                Potem {priceAfterTrial}, odnawiane automatycznie.
              </span>{' '}
              Anuluj w każdej chwili.
            </p>
          )}
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2 sm:pl-13">
        <Button
          type="button"
          variant="outline"
          size="lg"
          className={cn(
            BUTTON_FOCUS_CLASS,
            'text-muted-foreground hover:text-card-foreground rounded-lg bg-transparent px-3.5 shadow-none max-[359px]:flex-1 dark:border-white/15 dark:bg-transparent dark:hover:bg-white/5'
          )}
          onClick={dismiss}
        >
          Nie teraz
        </Button>
        <Button
          asChild
          size="lg"
          className={cn(
            BUTTON_FOCUS_CLASS,
            'rounded-lg bg-[#6466E6] px-3.5 text-white shadow-none hover:bg-[#5B5DD8] max-sm:flex-1'
          )}
        >
          <Link
            href="/pricing"
            onClick={() => {
              trackEvent('TrialOfferClick');
              snooze();
            }}
          >
            Wypróbuj Premium
            <ChevronRight aria-hidden className="text-white/80" />
          </Link>
        </Button>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Zamknij ofertę"
        className={cn(
          BUTTON_FOCUS_CLASS,
          'text-muted-foreground hover:text-card-foreground absolute top-2 right-2 rounded-lg dark:hover:bg-white/5'
        )}
        onClick={dismiss}
      >
        <X aria-hidden />
      </Button>
    </aside>
  );
}
