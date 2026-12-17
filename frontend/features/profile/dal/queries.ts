import 'server-only';

import { cookies } from 'next/headers';
import { cache } from 'react';

import { CACHE_TAGS } from '@/lib/tags';
import { actionErr, actionOk } from '@/lib/types/result';
import { getUserFromCookie } from '@/lib/utils/get-user-from-cookie';

import { getUserProfileService } from './services';

export const getUserProfileQuery = cache(async () => {
  const userId = getUserFromCookie(await cookies());
  if (!userId) {
    return actionErr({
      type: 'Unauthorized',
      message: 'Sesja wygasła. Zaloguj się ponownie',
    } as const);
  }

  const result = await getUserProfileService({
    cache: 'force-cache',
    next: { tags: [CACHE_TAGS.userProfile(userId)], revalidate: 3600 },
  });

  return result.match(
    (response) => actionOk(response),
    (error) => (error.type === 'ProfileNotFound' ? actionOk(null) : actionErr(error))
  );
});
