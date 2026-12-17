'use client';

import { ArrowRight, Compass, FilePenLine, FileText } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { createContext, type ReactNode, useContext, useEffect, useState } from 'react';

import { ReadError } from '@/components/SupportComponents/ReadState';
import { Button } from '@/components/ui/button';
import { CREATE_CV_PATH, CV_LIST_PATH, TOOL_DESTINATIONS } from '@/features/auth/tool-destination';
import { useTokenBalanceContext } from '@/features/billing/components/SubscriptionTokenProvider';
import { ASSISTANT_RECOMMENDATIONS_PRICE } from '@/features/billing/constants';
import { useProfileContext } from '@/features/profile/components/ProfileProvider';
import UploadCvButton from '@/features/profile/components/UploadCvButton';
import type { CvListItemDto } from '@/lib/types/cv';
import { cn } from '@/lib/utils';

const CareerFirst = createContext(false);

// Keep the user's choice only while this dashboard layout is mounted.
export function DashboardIntentProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [careerFirst, setCareerFirst] = useState(false);
  useEffect(() => {
    if (pathname === CV_LIST_PATH) setCareerFirst(false);
    if (
      [
        '/dashboard/profile',
        '/dashboard/assistant',
        '/dashboard/market-analysis',
        '/dashboard/roadmap',
      ].includes(pathname)
    ) {
      setCareerFirst(true);
    }
  }, [pathname]);
  return <CareerFirst.Provider value={careerFirst}>{children}</CareerFirst.Provider>;
}

type LatestCv = Pick<CvListItemDto, 'id' | 'name' | 'lastModifiedAt'>;

export default function DashboardActions({
  latest,
  listFailed,
  hasRecommendations,
}: {
  latest: LatestCv | null;
  listFailed: boolean;
  hasRecommendations: boolean;
}) {
  const { profile, profileUnavailable } = useProfileContext();
  const { hasActiveSubscription } = useTokenBalanceContext();
  const careerFirst = useContext(CareerFirst);
  const started = !!(latest || profile || hasRecommendations);
  const careerPath =
    hasRecommendations || profile ? TOOL_DESTINATIONS['/assistant'] : '/dashboard/profile?edit=1';
  const date = latest && new Date(latest.lastModifiedAt);
  const card =
    'bg-card text-card-foreground flex min-w-0 flex-col items-start gap-3 rounded-2xl border p-5 sm:p-6';
  const icon =
    'rounded-xl bg-violet-100 p-2.5 text-violet-700 dark:bg-violet-400/15 dark:text-violet-300';
  const action =
    'min-h-11 w-full rounded-xl bg-[#6741ca] px-4 font-medium text-white hover:bg-[#5733b9] sm:w-auto';
  const cv = listFailed ? (
    <ReadError
      key="cv"
      title="Nie udało się wczytać Twoich CV"
      description="Spróbuj ponownie, aby wrócić do ostatniego dokumentu."
    />
  ) : (
    <article
      key="cv"
      className={cn(
        card,
        'relative overflow-hidden bg-linear-to-br from-violet-500/10 via-transparent to-transparent'
      )}
    >
      <span className={icon}>
        {latest ? <FilePenLine aria-hidden /> : <FileText aria-hidden />}
      </span>
      <div className="max-w-full space-y-1">
        <h2 className="text-xl font-semibold wrap-anywhere">
          {latest ? latest.name : 'Przygotuj CV'}
        </h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          {latest
            ? date && Number.isFinite(date.getTime())
              ? `Ostatnia edycja · ${date.toLocaleDateString('pl-PL')}`
              : 'Ostatnio edytowane CV'
            : 'Zacznij od pustego dokumentu. Edycja i pobieranie PDF są bezpłatne. Profil możesz uzupełnić później.'}
        </p>
      </div>
      <div className="mt-auto flex w-full flex-wrap items-center gap-3 pt-1">
        <Button asChild className={action}>
          <Link href={latest ? `/resume/${encodeURIComponent(latest.id)}` : CREATE_CV_PATH}>
            {latest ? 'Kontynuuj edycję CV' : 'Utwórz CV'} <ArrowRight aria-hidden />
          </Link>
        </Button>
        {latest && (
          <Link href={CV_LIST_PATH} className="text-sm font-medium underline underline-offset-4">
            Wszystkie CV
          </Link>
        )}
      </div>
    </article>
  );
  const career =
    profileUnavailable && !hasRecommendations ? (
      <ReadError key="career" title="Nie udało się wczytać profilu" />
    ) : (
      <article key="career" className={card}>
        <span className={icon}>
          <Compass aria-hidden />
        </span>
        <div className="space-y-1">
          <h2 className="text-xl font-semibold">
            {hasRecommendations ? 'Twoje rekomendacje' : 'Poznaj możliwe zawody'}
          </h2>
          <p className="text-muted-foreground text-sm leading-relaxed">
            {hasRecommendations ? (
              'Wróć do proponowanych ścieżek kariery i dopasowanych ofert pracy.'
            ) : (
              <>
                {profile
                  ? 'Doradca zaproponuje zawody na podstawie Twojego profilu.'
                  : 'Dodaj doświadczenie i umiejętności ręcznie lub zaimportuj CV. Na tej podstawie doradca zaproponuje zawody.'}{' '}
                {!hasActiveSubscription && (
                  <>Rekomendacje AI kosztują {ASSISTANT_RECOMMENDATIONS_PRICE} tokenów.</>
                )}
              </>
            )}
          </p>
        </div>
        <div className="mt-auto flex w-full flex-wrap items-start gap-3 pt-1">
          <Button asChild className={action}>
            <Link href={careerPath}>
              {hasRecommendations ? 'Zobacz rekomendacje' : 'Wybierz kierunek kariery'}
              <ArrowRight aria-hidden />
            </Link>
          </Button>
          {!profile && !hasRecommendations && <UploadCvButton openProfileAfterImport />}
        </div>
      </article>
    );
  return (
    <section aria-labelledby="dashboard-actions" className="font-poppins space-y-4">
      <h1
        id="dashboard-actions"
        className="text-foreground text-2xl font-semibold tracking-tight sm:text-3xl"
      >
        {listFailed || profileUnavailable
          ? 'Twoje narzędzia'
          : started
            ? 'Kontynuuj pracę'
            : 'Od czego chcesz zacząć?'}
      </h1>
      <div className="grid gap-4 lg:grid-cols-2">{careerFirst ? [career, cv] : [cv, career]}</div>
      {profileUnavailable && hasRecommendations && (
        <ReadError
          title="Nie udało się wczytać profilu"
          description="Zapisane rekomendacje są nadal dostępne."
        />
      )}
    </section>
  );
}
