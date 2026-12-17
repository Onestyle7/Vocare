import 'server-only';

import { err, Result } from 'neverthrow';
import { RequestInit } from 'next/dist/server/web/spec-extension/request';
import { z } from 'zod';

import { BaseAppError } from '@/lib/types/result';

import {
  billingApiClient,
  BillingType,
  CancelSubscriptionResult,
  CheckoutSessionSummary,
  CreateSubscriptionCommand,
  CreateSubscriptionResult,
  CustomerPortalResult,
  PaymentHistoryResult,
  SubscriptionDetailsResult,
  SubscriptionTokenStatusResult,
} from './api';

export type CheckoutError = BaseAppError<
  'AlreadySubscribedError' | 'PaymentInitError' | 'Unauthorized' | 'PaymentNotFound'
>;
export type SubscriptionStatusError = BaseAppError<'Unauthorized' | 'PaymentNotFound'>;
export type CustomerPortalError = SubscriptionStatusError;

export type CancelSubscriptionError = BaseAppError<
  'Unauthorized' | 'PaymentNotFound' | 'NoActiveSubscription' | 'AlreadyCanceled'
>;
export type PaymentHistoryError = BaseAppError<'Unauthorized' | 'InvalidLimit'>;
export type CheckoutSessionError = BaseAppError<'Unauthorized' | 'CheckoutSessionNotFound'>;

export async function getSubscriptionTokenStatusService(
  requestOptions: RequestInit
): Promise<Result<SubscriptionTokenStatusResult, SubscriptionStatusError>> {
  const result = await billingApiClient.get<SubscriptionTokenStatusResult>(
    '/access-status',
    requestOptions
  );

  return result
    .map((response) => response.data)
    .mapErr((error): SubscriptionStatusError => {
      switch (error.type) {
        case 'UnauthorizedError': {
          return {
            type: 'Unauthorized',
            message: 'Zaloguj się aby wyświetlić informacje o tokenach lub subskrybcji',
            details: error.details,
          };
        }
        case 'NotFoundError': {
          return {
            type: 'PaymentNotFound',
            message: 'Nie znaleziono informacji o płatności dla tego użytkownika',
            details: error.details,
          };
        }
        case 'BadRequestError':
        default: {
          return {
            type: 'GenericApiError',
            message: 'Wystąpił błąd podczas pobierania statusu tokenów / subskrybcji',
            details: error.details,
          };
        }
      }
    });
}

export async function getSubscriptionDetailsService(
  requestOptions: RequestInit
): Promise<Result<SubscriptionDetailsResult, SubscriptionStatusError>> {
  const result = await billingApiClient.get<SubscriptionDetailsResult>(
    '/subscription-status',
    requestOptions
  );

  return result
    .map((response) => response.data)
    .mapErr((error): SubscriptionStatusError => {
      switch (error.type) {
        case 'UnauthorizedError': {
          return {
            type: 'Unauthorized',
            message: 'Zaloguj się aby wyświetlić informacje o subskrypcji',
            details: error.details,
          };
        }
        case 'NotFoundError': {
          return {
            type: 'PaymentNotFound',
            message: 'Nie znaleziono informacji o płatności dla tego użytkownika',
            details: error.details,
          };
        }
        default: {
          return {
            type: 'GenericApiError',
            message: 'Wystąpił błąd podczas pobierania statusu subskrypcji',
            details: error.details,
          };
        }
      }
    });
}

export async function getCustomerPortalService() {
  const result = await billingApiClient.post<CustomerPortalResult>('/customer-portal');

  return result
    .map((response) => response.data)
    .mapErr((error): CustomerPortalError => {
      switch (error.type) {
        case 'UnauthorizedError': {
          return {
            type: 'Unauthorized',
            message: 'Zaloguj się aby wyświetlić informacje o tokenach lub subskrybcji',
            details: error.details,
          };
        }
        case 'NotFoundError': {
          return {
            type: 'PaymentNotFound',
            message: 'Nie znaleziono informacji o płatności dla tego użytkownika',
            details: error.details,
          };
        }
        case 'BadRequestError':
        default: {
          return {
            type: 'GenericApiError',
            message: 'Wystąpił błąd podczas pobierania statusu tokenów / subskrybcji',
            details: error.details,
          };
        }
      }
    });
}

export async function createSubscriptionService(
  subscriptionType: BillingType,
  command: CreateSubscriptionCommand
): Promise<Result<CreateSubscriptionResult, CheckoutError>> {
  const endpoint =
    subscriptionType === 'subscription'
      ? '/create-subscription-checkout'
      : '/create-checkout-session';

  const result = await billingApiClient.post<CreateSubscriptionResult>(endpoint, command);

  return result
    .map((response) => response.data)
    .mapErr((error): CheckoutError => {
      switch (error.type) {
        case 'ConflictError':
          return {
            type: 'AlreadySubscribedError',
            message: 'Posiadasz już aktywną subskrybcje',
            details: error.details,
          };
        case 'BadRequestError': {
          return {
            type: 'PaymentInitError',
            message: 'Błąd podczas konfiguracji płatności. Sprawdź wybrane opcje.',
            details: error.details,
          };
        }
        case 'UnauthorizedError': {
          return {
            type: 'Unauthorized',
            message: 'Zaloguj się żeby dokonać płatności',
          };
        }
        default: {
          return {
            type: 'GenericApiError',
            message: 'Wystąpił błąd podczas inicjowania płatności. Spróbuj ponownie później',
            details: error.details,
          };
        }
      }
    });
}

export async function cancelSubscriptionService(): Promise<
  Result<CancelSubscriptionResult, CancelSubscriptionError>
> {
  const result = await billingApiClient.post<CancelSubscriptionResult>('/cancel-subscription');

  return result
    .map((response) => response.data)
    .mapErr((error): CancelSubscriptionError => {
      switch (error.type) {
        case 'UnauthorizedError': {
          return {
            type: 'Unauthorized',
            message: 'Zaloguj się aby anulować subskrypcję',
            details: error.details,
          };
        }
        case 'NotFoundError': {
          return {
            type: 'PaymentNotFound',
            message: 'Nie znaleziono informacji o płatności dla tego użytkownika',
            details: error.details,
          };
        }
        case 'BadRequestError':
        default: {
          return {
            type: 'GenericApiError',
            message: 'Wystąpił nieoczekiwany błąd',
            details: error.details,
          };
        }
      }
    });
}

export async function getPaymentHistoryService(
  limit: number = 50,
  requestOptions?: RequestInit
): Promise<Result<PaymentHistoryResult, PaymentHistoryError>> {
  const result = await billingApiClient.get<PaymentHistoryResult>(
    `/payment-history?limit=${limit}`,
    requestOptions
  );

  return result
    .map((response) => response.data)
    .mapErr((error): PaymentHistoryError => {
      switch (error.type) {
        case 'UnauthorizedError': {
          return {
            type: 'Unauthorized',
            message: 'Zaloguj się aby wyświetlić historię płatności',
            details: error.details,
          };
        }
        case 'BadRequestError': {
          return {
            type: 'InvalidLimit',
            message: 'Nieprawidłowy parametr limitu',
            details: error.details,
          };
        }
        default: {
          return {
            type: 'GenericApiError',
            message: 'Wystąpił błąd podczas pobierania historii płatności',
            details: error.details,
          };
        }
      }
    });
}

const checkoutSummarySchema = z.object({
  sessionId: z.string(),
  status: z.string(),
  paymentStatus: z.string(),
  mode: z.string(),
  isTrial: z.boolean(),
  amountTotal: z.number().finite().nonnegative(),
  currency: z.string().regex(/^[A-Za-z]{3}$/),
  priceId: z.string(),
  packageName: z.string(),
});

export async function getCheckoutSessionSummaryService(
  sessionId: string
): Promise<Result<CheckoutSessionSummary, CheckoutSessionError>> {
  // Each return from Stripe is a different session, so nothing to cache
  const result = await billingApiClient.get<CheckoutSessionSummary>(
    `/checkout-session/${encodeURIComponent(sessionId)}`,
    { cache: 'no-store' }
  );
  if (result.isOk() && !checkoutSummarySchema.safeParse(result.value.data).success) {
    return err({ type: 'GenericApiError', message: 'Nie udało się odczytać danych płatności.' });
  }

  return result
    .map((response) => response.data)
    .mapErr((error): CheckoutSessionError => {
      switch (error.type) {
        case 'UnauthorizedError': {
          return {
            type: 'Unauthorized',
            message: 'Zaloguj się, aby sprawdzić płatność',
            details: error.details,
          };
        }
        case 'NotFoundError': {
          return {
            type: 'CheckoutSessionNotFound',
            message: 'Nie znaleziono tej płatności',
            details: error.details,
          };
        }
        default: {
          return {
            type: 'GenericApiError',
            message: 'Nie udało się sprawdzić płatności',
            details: error.details,
          };
        }
      }
    });
}
