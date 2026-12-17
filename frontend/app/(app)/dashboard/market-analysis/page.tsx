import type { Metadata } from 'next';

import { ReadState } from '@/components/SupportComponents/ReadState';
import { forceLoginRedirect } from '@/features/auth/utils/login-redirect';
import DetailedMarketAnalysis from '@/features/market-analysis/components/DetailedMarketAnalysis';
import { getLatestMarketAnalysisQuery } from '@/features/market-analysis/dal/queries';
import { canRetainRead } from '@/lib/types/result';

export const metadata: Metadata = { title: { absolute: 'Analiza rynku pracy · Vocare' } };

export default async function MarketAnalysisPage() {
  const [error, analysis] = await getLatestMarketAnalysisQuery();
  if (error?.type === 'Unauthorized') await forceLoginRedirect();
  const failed = !!error && error.type !== 'NoAnalysis' && error.type !== 'MissingCareerPaths';
  return (
    <ReadState
      failed={failed}
      retain={error ? canRetainRead(error) : !!analysis}
      title="Nie udało się wczytać analizy rynku"
      description="Spróbuj ponownie pobrać ostatni raport. To nie zużywa tokenów."
    >
      <DetailedMarketAnalysis initialAnalysis={analysis} initialError={error} />
    </ReadState>
  );
}
