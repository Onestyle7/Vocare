import type { Metadata } from 'next';
import { Suspense } from 'react';

import { ReadError } from '@/components/SupportComponents/ReadState';
import { forceLoginRedirect } from '@/features/auth/utils/login-redirect';
import { getPaymentHistoryQuery } from '@/features/billing/dal/queries';
import AttributesCard from '@/features/dashboard/components/attributes-card';
import DashboardActions from '@/features/dashboard/components/DashboardActions';
import ProgressDoubleCard from '@/features/dashboard/components/progress-double-card';
import SummaryCard from '@/features/dashboard/components/summary-card';
import TransactionCard from '@/features/dashboard/components/transaction-card';
import {
  getUserAttributesQuery,
  getUserProfileSummaryQuery,
} from '@/features/dashboard/dal/queries';
import {
  parseProfileAttributesForChart,
  parseProfileSummary,
} from '@/features/dashboard/dashboard-utils';
import { getUserProfileQuery } from '@/features/profile/dal/queries';
import { getUserCvsQuery } from '@/features/resume/dal/queries';

export const metadata: Metadata = { title: { absolute: 'Pulpit · Vocare' } };

function PanelPlaceholder({ label }: { label: string }) {
  return (
    <div role="status" className="bg-muted h-64 rounded-2xl motion-safe:animate-pulse">
      <span className="sr-only">{label}</span>
    </div>
  );
}

async function Payments() {
  const [error, history] = await getPaymentHistoryQuery(5);
  if (error?.type === 'Unauthorized') await forceLoginRedirect();
  if (
    error ||
    !Array.isArray(history?.payments) ||
    history.payments.some((payment) => !payment || !Number.isFinite(Date.parse(payment.createdAt)))
  ) {
    return <ReadError title="Nie udało się wczytać historii transakcji" />;
  }
  if (!history.payments.length) return null;
  return <TransactionCard data={history.payments} className="max-h-96" />;
}

async function Attributes() {
  const [error, attributes] = await getUserAttributesQuery();
  if (error?.type === 'Unauthorized') await forceLoginRedirect();
  if (error?.type === 'EmptyProfile') return null;
  if (error || !attributes) return <ReadError title="Nie udało się wczytać atrybutów profilu" />;
  return <AttributesCard data={parseProfileAttributesForChart(attributes)} className="min-h-80" />;
}

async function Overview() {
  const [[summaryError, summary], [listError, cvs], [profileError, profile]] = await Promise.all([
    getUserProfileSummaryQuery(),
    getUserCvsQuery(),
    getUserProfileQuery(),
  ]);
  if ([summaryError, listError, profileError].some((error) => error?.type === 'Unauthorized')) {
    await forceLoginRedirect();
  }
  const last = cvs?.toSorted(
    (a, b) => Date.parse(b.lastModifiedAt) - Date.parse(a.lastModifiedAt)
  )[0];
  const hasActivity =
    summary &&
    (summary.recommendationsCount > 0 ||
      summary.analysisCount > 0 ||
      summary.roadmapsCount > 0 ||
      summary.cvsCount > 0);
  const hasProfile = !!profile && !!summary && summary.profileCompletionPercentage > 0;
  return (
    <>
      <DashboardActions
        latest={last ? { id: last.id, name: last.name, lastModifiedAt: last.lastModifiedAt } : null}
        listFailed={!!listError}
        hasRecommendations={(summary?.recommendationsCount ?? 0) > 0}
      />
      {summaryError && summaryError.type !== 'EmptyProfile' && (
        <ReadError title="Nie udało się wczytać podsumowania" />
      )}
      {(hasActivity || hasProfile) && (
        <div className="grid gap-4 lg:grid-cols-2 lg:[&>*:last-child:nth-child(odd)]:col-span-2">
          {hasActivity && <SummaryCard data={parseProfileSummary(summary)} />}
          {hasProfile && (
            <ProgressDoubleCard
              profileCompletionPercentage={summary.profileCompletionPercentage}
              salaryStats={summary.salaryProgressDto}
            />
          )}
          {hasProfile && (
            <Suspense fallback={<PanelPlaceholder label="Wczytuję atrybuty profilu" />}>
              <Attributes />
            </Suspense>
          )}
        </div>
      )}
    </>
  );
}

export default function DashboardPage() {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-5 p-4 sm:p-6">
      <Suspense fallback={<PanelPlaceholder label="Wczytuję narzędzia i dokumenty" />}>
        <Overview />
      </Suspense>
      <Suspense fallback={<PanelPlaceholder label="Wczytuję historię transakcji" />}>
        <Payments />
      </Suspense>
    </div>
  );
}
