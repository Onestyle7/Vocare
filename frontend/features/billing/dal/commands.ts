'use server';

import { redirect } from 'next/navigation';

import { invalidateUserTag } from '@/lib/tags';
import { actionErr, actionOk } from '@/lib/types/result';

import { checkoutStatus } from '../checkoutReturn';
import { BillingType, CreateSubscriptionCommand } from './api';
import { getCheckoutSessionSummaryQuery } from './queries';
import {
  cancelSubscriptionService,
  createSubscriptionService,
  getCustomerPortalService,
  getSubscriptionTokenStatusService,
} from './services';

export async function getSubscriptionStatusAction() {
  const result = await getSubscriptionTokenStatusService({ cache: 'no-store' });

  return result.match(
    (data) => actionOk(data),
    (error) => actionErr(error)
  );
}

export async function refreshBillingAccessCommand() {
  await invalidateUserTag(['subscriptionStatus', 'cvLimits']);
}

// The API checks ownership. Never accept a purchase, price or entitlement from the browser.
export async function verifyCheckoutCommand(sessionId: string) {
  const [error, summary] = await getCheckoutSessionSummaryQuery(sessionId);
  if (error) return actionErr(error);
  const status = checkoutStatus(summary);
  if (status === 'trial' || status === 'tokens' || status === 'subscription') {
    await refreshBillingAccessCommand();
    return actionOk({ status, summary } as const);
  }
  return actionOk({ status, summary: null } as const);
}

export async function createCheckout(
  subscriptionType: BillingType,
  command: CreateSubscriptionCommand
) {
  const result = await createSubscriptionService(subscriptionType, command);
  return result.match(
    async (result) => {
      await invalidateUserTag('subscriptionStatus');
      redirect(result.url);
    },
    (error) => actionErr(error)
  );
}

export async function getCustomerPortalUrl() {
  const result = await getCustomerPortalService();

  return result.match(
    (response) => {
      redirect(response.url);
    },
    (error) => actionErr(error)
  );
}

export async function cancelSubscriptionCommand() {
  const result = await cancelSubscriptionService();

  return result.match(
    async (response) => {
      await invalidateUserTag('subscriptionStatus');
      return actionOk(response);
    },
    (error) => actionErr(error)
  );
}
