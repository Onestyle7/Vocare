import { err, ok, Result } from 'neverthrow';
import { RequestInit } from 'next/dist/server/web/spec-extension/request';

import { isOfferId } from '@/features/auth/tool-destination';
import type { MatchedCvOffer } from '@/lib/types/jobOffers';
import { BaseAppError } from '@/lib/types/result';

import { getOfferSourceLabel } from '../utils/jobOfferDisplay';
import { aiApiClient, AiCareerResponse, CareerPathMatchResult, jobOffersApiClient } from './api';
import { jobMatchesSchema, jobOfferDetailsSchema, recommendationSchema } from './schemas';

export type AssistantDomainError = BaseAppError<
  'Unauthorized' | 'NoRecommendation' | 'InsufficientTokens' | 'AiServiceUnavailable' | 'NoProfile'
>;

export type JobMatchDomainError = BaseAppError<'Unauthorized' | 'NoRecommendation'>;

export async function getLastRecommendationService(
  requestOptions?: RequestInit
): Promise<Result<AiCareerResponse, AssistantDomainError>> {
  const result = await aiApiClient.get<AiCareerResponse>('/last-recommendation', requestOptions);

  if (result.isOk()) {
    if (result.value.data === null)
      return err({ type: 'NoRecommendation', message: 'Brak ostatniej rekomendacji' });
    if (!recommendationSchema.safeParse(result.value.data).success) {
      return err({ type: 'GenericApiError', message: 'Nie udało się odczytać rekomendacji.' });
    }
  }
  return result
    .map((response) => response.data)
    .mapErr((error): AssistantDomainError => {
      switch (error.type) {
        case 'UnauthorizedError':
          return {
            type: 'Unauthorized',
            message: 'Zaloguj się, aby wyświetlić rekomendacje',
            details: error.details,
          };
        case 'NotFoundError':
          if (error.details?.errorCode !== 'RECOMMENDATION_NOT_FOUND') {
            return {
              type: 'GenericApiError',
              message: 'Nie udało się odczytać rekomendacji.',
              details: error.details,
            };
          }
          return {
            type: 'NoRecommendation',
            message: 'Brak ostatniej rekomendacji',
            details: error.details,
          };
        default:
          return {
            type: 'GenericApiError',
            message: 'Błąd podczas pobierania ostatniej rekomendacji',
            details: error.details,
          };
      }
    });
}

export async function generateRecommendationsService(
  requestOptions?: RequestInit
): Promise<Result<AiCareerResponse, AssistantDomainError>> {
  const result = await aiApiClient.get<AiCareerResponse>('/recommendations', requestOptions);

  return result
    .map((response) => response.data)
    .mapErr((error): AssistantDomainError => {
      if (error.details?.errorCode === 'INSUFFICIENT_TOKENS') {
        return {
          type: 'InsufficientTokens',
          message: 'Brak tokenów lub subskrypcja nieaktywna.',
          details: error.details,
        };
      }

      switch (error.type) {
        case 'UnauthorizedError':
          return {
            type: 'Unauthorized',
            message: 'Zaloguj się, aby wygenerować rekomendacje',
            details: error.details,
          };
        case 'ForbiddenError':
          return {
            type: 'InsufficientTokens',
            message: 'Brak tokenów lub subskrypcja nieaktywna.',
            details: error.details,
          };
        case 'NotFoundError':
          return {
            type: 'NoProfile',
            message: 'Profil użytkownika nie został znaleziony.',
            details: error.details,
          };
        case 'BadGatewayError':
        case 'ServiceUnavailableError':
        case 'GatewayTimeoutError':
          return {
            type: 'AiServiceUnavailable',
            message: 'Błąd usługi AI, spróbuj ponownie później.',
            details: error.details,
          };
        default:
          return {
            type: 'GenericApiError',
            message: 'Błąd podczas generowania rekomendacji',
            details: error.details,
          };
      }
    });
}

export async function getDetailedJobMatchesService(
  requestOptions?: RequestInit
): Promise<Result<CareerPathMatchResult[], JobMatchDomainError>> {
  const result = await jobOffersApiClient.get<CareerPathMatchResult[]>(
    '/matching/my-recommendations/detailed',
    requestOptions
  );

  if (result.isOk() && !jobMatchesSchema.safeParse(result.value.data).success) {
    return err({ type: 'GenericApiError', message: 'Nie udało się odczytać ofert pracy.' });
  }
  return result
    .map((response) => response.data)
    .mapErr((error): JobMatchDomainError => {
      switch (error.type) {
        case 'UnauthorizedError':
          return {
            type: 'Unauthorized',
            message: 'Zaloguj się, aby pobrać oferty',
            details: error.details,
          };
        case 'NotFoundError':
          return {
            type: 'NoRecommendation',
            message: 'Brak rekomendacji lub dopasowanych ofert',
            details: error.details,
          };
        default:
          return {
            type: 'GenericApiError',
            message: 'Błąd podczas pobierania ofert pracy',
            details: error.details,
          };
      }
    });
}

type MatchedOfferError = BaseAppError<'Unauthorized' | 'OfferUnavailable'>;

export async function getMatchedCvOfferService(
  offerId: string
): Promise<Result<MatchedCvOffer, MatchedOfferError>> {
  const unavailable = err({
    type: 'OfferUnavailable',
    message: 'Oferta wygasła lub nie jest już dostępna w Twoich dopasowaniach.',
  } as const);
  if (!isOfferId(offerId)) return unavailable;

  // A URL is not proof of a match. Verify the current user's matches before fetching details.
  const matches = await getDetailedJobMatchesService({ cache: 'no-store' });
  if (matches.isErr()) {
    if (matches.error.type === 'NoRecommendation') return unavailable;
    return err({ ...matches.error, type: matches.error.type });
  }
  const match = matches.value
    .flatMap((path) => path.matchedOffers)
    .find((offer) => offer.id.toLowerCase() === offerId.toLowerCase());
  if (!match) return unavailable;

  const response = await jobOffersApiClient.get<unknown>(`/${match.id}`, { cache: 'no-store' });
  if (response.isErr()) {
    const error = response.error;
    if (error.type === 'UnauthorizedError')
      return err({ type: 'Unauthorized', message: 'Zaloguj się ponownie.' });
    if (error.type === 'ForbiddenError' || error.details?.errorCode === 'JOB_OFFER_NOT_FOUND')
      return unavailable;
    return err({
      type: 'GenericApiError',
      message: 'Nie udało się pobrać oferty.',
      details: error.details,
    });
  }
  const result = jobOfferDetailsSchema.safeParse(response.value.data);
  if (!result.success || result.data.id.toLowerCase() !== offerId.toLowerCase()) {
    return err({ type: 'GenericApiError', message: 'Nie udało się odczytać oferty.' });
  }
  const offer = result.data;
  if (!offer.isActive) return unavailable;
  // Older API deployments may still return only HTML. Never paste the markup into the form.
  const plainText =
    offer.plainTextDescription?.trim() ||
    (!/<[a-z!/][^>]*>/i.test(offer.description) ? offer.description.trim() : '');
  return ok({
    id: offer.id,
    title: offer.title,
    companyName: offer.companyName,
    sourceLabel: getOfferSourceLabel(match.source),
    description: plainText || match.descriptionPreview?.trim() || '',
    previewOnly: !plainText,
  });
}
