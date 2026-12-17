'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import { ScrollParallax } from 'react-just-parallax';

import { shape1 } from '@/features/marketing/constants';

import { applyPricingOffers, type PricingOffers } from '../billingUtils';
import { trackCheckoutStarted } from '../checkoutTracking';
import {
  ACTIVE_SUBSCRIPTION_STATUSES,
  type BillingPeriod,
  DEFAULT_TRIAL_DAYS,
  premiumQuarterlyVariant,
  pricingPlans,
} from '../constants';
import { getSubscriptionStatusAction } from '../dal/commands';
import { useBillingActions } from '../hooks/useBillingActions';
import { type PricingIntent, pricingPath, readPricingIntent } from '../pricingIntent';
import type { PricingPlan } from '../types';
import { BillingPeriodSwitch } from './BillingPeriodSwitch';
import { ConfirmPricingChoice } from './ConfirmPricingChoice';
import { PricingCard } from './PricingCard';
import { PricingComparison } from './PricingComparison';

interface PricingInteractiveProps {
  showGlow?: boolean;
  showShapes?: boolean;
}

export function PricingInteractive({
  showGlow = true,
  showShapes = true,
}: PricingInteractiveProps) {
  const { handleCheckout, handleCustomerPortal, isPending } = useBillingActions();

  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [hasActiveSubscription, setHasActiveSubscription] = useState<boolean>(false);
  // Niezalogowani widzą domyślny trial – po zalogowaniu API mówi, czy konto się kwalifikuje
  const [offers, setOffers] = useState<PricingOffers>({
    trialDays: DEFAULT_TRIAL_DAYS,
    consentDiscount: null,
  });
  const [billingPeriod, setBillingPeriod] = useState<BillingPeriod>('monthly');
  const quarterlyPriceId = premiumQuarterlyVariant.priceId;
  const [choice, setChoice] = useState<PricingIntent | null>(null);
  const [accountState, setAccountState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [retry, setRetry] = useState(0);
  const unavailable =
    choice?.plan === 'premium' && choice.period === 'quarterly' && !quarterlyPriceId;

  useEffect(() => {
    let isMounted = true;
    // Keep the public pricing page static. Resolve the return only after hydration.
    const intent =
      window.location.pathname === '/pricing'
        ? readPricingIntent(new URLSearchParams(window.location.search))
        : null;
    setChoice(intent);
    if (intent?.plan === 'premium' && (intent.period === 'monthly' || quarterlyPriceId)) {
      setBillingPeriod(intent.period);
    }
    getSubscriptionStatusAction()
      .then(([error, data]) => {
        if (!isMounted) return;
        if (error) {
          if (error.type === 'Unauthorized') {
            setIsAuthenticated(false);
            setHasActiveSubscription(false);
            setAccountState('ready');
          } else {
            setAccountState('error');
          }
          return;
        }
        if (data) {
          setAccountState('ready');
          setIsAuthenticated(true);
          setHasActiveSubscription(ACTIVE_SUBSCRIPTION_STATUSES.includes(data.subscriptionStatus));
          setOffers({
            trialDays: data.trialDays ?? null,
            consentDiscount: data.consentDiscount ?? null,
          });
        }
      })
      .catch(() => {
        if (isMounted) setAccountState('error');
      });

    return () => {
      isMounted = false;
    };
  }, [quarterlyPriceId, retry]);

  const dismissChoice = () => {
    setChoice(null);
    const url = new URL(window.location.href);
    url.searchParams.delete('plan');
    url.searchParams.delete('period');
    window.history.replaceState(null, '', url.pathname + url.search + url.hash);
  };
  const selectPlan = (plan: PricingPlan) => {
    if (isPending || !isAuthenticated || plan.type === 'free') return;
    if (hasActiveSubscription && plan.type === 'subscription') {
      handleCustomerPortal();
      return;
    }
    trackCheckoutStarted({
      priceId: plan.priceId,
      name: plan.name,
      value: plan.price,
      isTrial: plan.type === 'subscription' && Boolean(offers.trialDays),
    });
    handleCheckout(plan.priceId, plan.type);
  };
  const plans = pricingPlans.map((basePlan) => {
    const variant =
      basePlan.type === 'subscription' && billingPeriod === 'quarterly' && quarterlyPriceId
        ? { ...basePlan, ...premiumQuarterlyVariant, priceId: quarterlyPriceId }
        : basePlan;
    return applyPricingOffers(variant, offers);
  });
  const requestedPlan =
    choice && isAuthenticated && !unavailable && accountState === 'ready'
      ? plans.find((plan) =>
          choice.plan === 'premium'
            ? plan.type === 'subscription' && !hasActiveSubscription
            : plan.type === 'tokens'
        )
      : undefined;

  return (
    <div className="relative isolate mt-8 mb-10 w-full px-4 md:px-6">
      {requestedPlan && (
        <ConfirmPricingChoice
          plan={requestedPlan}
          period={billingPeriod}
          trialDays={offers.trialDays}
          onClose={dismissChoice}
          onConfirm={() => selectPlan(requestedPlan)}
          pending={isPending}
        />
      )}
      {unavailable && (
        <p
          role="status"
          className="bg-card text-card-foreground mx-auto mb-6 max-w-xl rounded-xl border p-4"
        >
          Wariant kwartalny nie jest już dostępny. Wybierz inny plan, aby kontynuować.
        </p>
      )}
      {accountState === 'error' && (
        <div
          role="alert"
          className="bg-card text-card-foreground mx-auto mb-6 max-w-xl rounded-xl border p-4"
        >
          Nie udało się sprawdzić warunków dla Twojego konta.{' '}
          <button
            type="button"
            className="min-h-11 underline"
            onClick={() => {
              setAccountState('loading');
              setRetry((value) => value + 1);
            }}
          >
            Spróbuj ponownie
          </button>
        </div>
      )}
      {showGlow && (
        <div
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-1/2 -z-10 -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
          style={{
            width: 'min(80vw, 960px)',
            height: 'min(70vh, 780px)',
            background:
              'radial-gradient(ellipse at center, rgba(145,94,255,0.28) 0%, rgba(145,94,255,0.16) 45%, rgba(145,94,255,0.06) 65%, transparent 75%)',
            filter: 'blur(32px)',
          }}
        />
      )}
      {accountState !== 'error' && (
        <PricingComparison
          plans={plans}
          trialDays={hasActiveSubscription ? null : offers.trialDays}
        />
      )}
      <div className="font-grotesk relative mx-auto grid w-full max-w-xl items-stretch gap-6 lg:max-w-none lg:grid-cols-3 lg:grid-rows-[max-content_1fr] lg:gap-y-0 xl:gap-x-8">
        {showShapes && (
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-x-clip">
            <ScrollParallax isAbsolutelyPositioned>
              <div className="absolute top-1/5 -left-4 sm:top-1/7 xl:top-0">
                <Image src={shape1} alt="" width={78} height={78} className="-rotate-20" />
              </div>
              <div className="absolute top-1/2 right-0 xl:-right-4">
                <Image src={shape1} alt="" width={78} height={78} className="-rotate-20" />
              </div>
            </ScrollParallax>
          </div>
        )}

        {plans.map((plan) => {
          const isCurrentSubscription =
            isAuthenticated && hasActiveSubscription && plan.type === 'subscription';
          const waiting = accountState === 'error' || (!!choice && accountState === 'loading');
          const href =
            plan.type === 'free'
              ? isAuthenticated
                ? '/dashboard'
                : '/sign-up'
              : !isAuthenticated && !waiting
                ? `/sign-up?callbackUrl=${encodeURIComponent(pricingPath(plan.type === 'tokens' ? { plan: 'tokens' } : { plan: 'premium', period: billingPeriod }))}`
                : undefined;

          return (
            <PricingCard
              key={plan.type}
              plan={plan}
              isPending={isPending || (waiting && accountState === 'loading')}
              disabled={accountState === 'error'}
              href={href}
              periodSwitch={
                plan.type === 'subscription' && quarterlyPriceId ? (
                  <BillingPeriodSwitch
                    value={billingPeriod}
                    onChange={(period) => {
                      if (choice) dismissChoice();
                      setBillingPeriod(period);
                    }}
                  />
                ) : undefined
              }
              ctaLabel={
                isCurrentSubscription
                  ? 'Zarządzaj subskrypcją'
                  : isAuthenticated && plan.type === 'free'
                    ? 'Przejdź do pulpitu'
                    : plan.ctaLabel
              }
              onSelect={() => selectPlan(plan)}
            />
          );
        })}
      </div>
    </div>
  );
}
