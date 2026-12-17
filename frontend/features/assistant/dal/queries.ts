import 'server-only';

import { cookies } from 'next/headers';
import { cache } from 'react';

import { CACHE_TAGS } from '@/lib/tags';
import { actionErr, actionOk } from '@/lib/types/result';
import { getUserFromCookie } from '@/lib/utils/get-user-from-cookie';

import {
  getDetailedJobMatchesService,
  getLastRecommendationService,
  getMatchedCvOfferService,
} from './services';

export const getLastRecommendationQuery = cache(async () => {
  const userId = getUserFromCookie(await cookies());
  if (!userId) {
    return actionErr({
      type: 'Unauthorized',
      message: 'Sesja wygasła. Zaloguj się ponownie',
    } as const);
  }

  const result = await getLastRecommendationService({
    cache: 'force-cache',
    next: { tags: [CACHE_TAGS.lastRecommendation(userId)], revalidate: 3600 },
  });

  return result.match(
    (response) => actionOk(response),
    (error) => (error.type === 'NoRecommendation' ? actionOk(null) : actionErr(error))
  );
});

export const getDetailedJobMatchesQuery = cache(async () => {
  const userId = getUserFromCookie(await cookies());
  if (!userId) {
    return actionErr({
      type: 'Unauthorized',
      message: 'Sesja wygasła. Zaloguj się ponownie',
    } as const);
  }

  const result = await getDetailedJobMatchesService({
    cache: 'force-cache',
    next: { tags: [CACHE_TAGS.jobMatches(userId)], revalidate: 3600 },
  });

  return result.match(
    (response) => actionOk(response),
    (error) => (error.type === 'NoRecommendation' ? actionOk([]) : actionErr(error))
  );
});

export const getMatchedCvOfferQuery = cache(async (offerId: string) => {
  if (!getUserFromCookie(await cookies())) {
    return actionErr({ type: 'Unauthorized', message: 'Zaloguj się ponownie.' } as const);
  }
  const result = await getMatchedCvOfferService(offerId);
  return result.match(
    (offer) => actionOk(offer),
    (error) => actionErr(error)
  );
});
