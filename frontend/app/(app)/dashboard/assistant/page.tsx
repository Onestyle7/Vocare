import type { Metadata } from 'next';

import AssistantPage from '@/features/assistant/components/MainPageAssisstant';
import {
  getDetailedJobMatchesQuery,
  getLastRecommendationQuery,
} from '@/features/assistant/dal/queries';
import { forceLoginRedirect } from '@/features/auth/utils/login-redirect';
import { canRetainRead } from '@/lib/types/result';

export const metadata: Metadata = { title: { absolute: 'Doradca kariery AI · Vocare' } };

export default async function Page() {
  const [[error, recommendation], [jobMatchesError, jobMatches]] = await Promise.all([
    getLastRecommendationQuery(),
    getDetailedJobMatchesQuery(),
  ]);
  if (error?.type === 'Unauthorized' || jobMatchesError?.type === 'Unauthorized') {
    await forceLoginRedirect();
  }

  return (
    <AssistantPage
      initialRecommendation={recommendation}
      recommendationError={error?.message}
      retainRecommendation={error ? canRetainRead(error) : !!recommendation}
      initialJobMatches={jobMatches ?? []}
      jobMatchesError={jobMatchesError?.message}
    />
  );
}
