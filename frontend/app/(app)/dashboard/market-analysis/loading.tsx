import MarketAnalysisSkeleton from '@/features/market-analysis/components/MarketAnalysisSkeleton';

export default function Loading() {
  return (
    <div role="status" aria-label="Wczytywanie">
      <MarketAnalysisSkeleton />
    </div>
  );
}
