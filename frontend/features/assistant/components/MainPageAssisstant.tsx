'use client';

import { BriefcaseBusiness, LoaderCircle } from 'lucide-react';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';

import { ReadError, ReadState } from '@/components/SupportComponents/ReadState';
import { Button } from '@/components/ui/button';
import ServiceCostConfirmationDialog from '@/features/billing/components/ServiceCostConfirmationDialog';
import { ASSISTANT_RECOMMENDATIONS_PRICE } from '@/features/billing/constants';
import { useProfileContext } from '@/features/profile/components/ProfileProvider';
import { CareerPathMatchResult } from '@/lib/types/jobOffers';
import { AiCareerResponse, CareerPath } from '@/lib/types/recommendation';

import { ASSISTANT_AUTO_GENERATE_CONFIRMATION_KEY } from '../constants';
import { useAssistantActions } from '../hooks/useAssistantActions';
import CareerPathSection from './CareerPathSection';
import GenerateRecommendation from './GenerateRecommendationFail';
import NoRecommendationsState from './NoRecommendationsState';

interface AssistantPageProps {
  initialRecommendation: AiCareerResponse | null;
  recommendationError?: string;
  retainRecommendation?: boolean;
  initialJobMatches: CareerPathMatchResult[];
  jobMatchesError?: string;
}

export default function AssistantPage(props: AssistantPageProps) {
  const { recommendationError, retainRecommendation, jobMatchesError, initialRecommendation } =
    props;

  useEffect(() => {
    // A read retry must never replay a previously confirmed, billable action.
    if (recommendationError) sessionStorage.removeItem(ASSISTANT_AUTO_GENERATE_CONFIRMATION_KEY);
  }, [recommendationError]);

  return (
    <ReadState
      title="Nie udało się wczytać rekomendacji"
      description="Ponowne wczytanie nie zużywa tokenów. Nie musisz ponownie uzupełniać profilu."
      failed={!!recommendationError}
      retain={retainRecommendation}
    >
      {jobMatchesError && initialRecommendation && (
        <ReadError
          className="m-4"
          title="Nie udało się wczytać ofert pracy"
          description="Rekomendacje są dostępne. Możesz ponowić wczytywanie ofert."
        />
      )}
      <AssistantContent {...props} />
    </ReadState>
  );
}

function AssistantContent({
  initialRecommendation,
  initialJobMatches,
  jobMatchesError,
}: AssistantPageProps) {
  const { profile, isProfileEmpty, profileUnavailable } = useProfileContext();

  const { handleGenerateNewRecommendations, handleAutoGenerateRecommendations, isAutoGenerating } =
    useAssistantActions();

  const searchParams = useSearchParams();
  const pathname = usePathname();

  const recommendations = initialRecommendation;
  const jobMatches = initialJobMatches;
  const offersError = jobMatchesError;

  const isLoading = isAutoGenerating;
  const isOffersLoading = isAutoGenerating;

  const [isConfirmDialogOpen, setIsConfirmDialogOpen] = useState(false);

  const shouldAutoGenerate = searchParams.get('autoGenerate') === '1';

  useEffect(() => {
    if (!shouldAutoGenerate) return;

    const params = new URLSearchParams(searchParams.toString());
    params.delete('autoGenerate');
    const newUrl = pathname + (params.toString() ? `?${params.toString()}` : '');
    // A route transition here can remount the form while the paid request is still in flight.
    // Only consume the one-shot parameter, leaving the current operation mounted.
    window.history.replaceState(null, '', newUrl + window.location.hash);

    const wasConfirmed = sessionStorage.getItem(ASSISTANT_AUTO_GENERATE_CONFIRMATION_KEY) === '1';
    sessionStorage.removeItem(ASSISTANT_AUTO_GENERATE_CONFIRMATION_KEY);

    // The dashboard layout provider can still contain the pre-save profile snapshot during
    // same-layout navigation. The one-shot confirmation is authoritative here; the backend
    // performs the final profile validation.
    if (wasConfirmed && !profileUnavailable) {
      void handleAutoGenerateRecommendations();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const matchByName = useMemo(() => {
    return new Map(jobMatches.map((match) => [match.careerPathName.trim().toLowerCase(), match]));
  }, [jobMatches]);

  if (isLoading) {
    return (
      <div
        role="status"
        className="font-poppins mx-auto flex min-h-[55dvh] max-w-lg flex-col items-center justify-center gap-4 px-6 text-center"
      >
        <LoaderCircle
          aria-hidden="true"
          className="text-action-link size-10 motion-safe:animate-spin dark:text-violet-300"
        />
        <p className="text-xl font-medium">
          Przygotowujemy rekomendacje na podstawie Twojego profilu
        </p>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Poczekaj na wynik. Nie musisz ponownie uruchamiać analizy.
        </p>
      </div>
    );
  }

  if (profileUnavailable && !recommendations) {
    return <ReadError className="m-4" title="Nie udało się wczytać profilu" />;
  }

  if (!recommendations && (isProfileEmpty || !profile)) {
    return <GenerateRecommendation />;
  }

  if (!recommendations) {
    return <NoRecommendationsState onGenerate={handleGenerateNewRecommendations} />;
  }

  return (
    <div className="font-grotesk mx-auto w-full max-w-6xl space-y-5 px-4 py-6 sm:p-8">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Doradca kariery AI</h1>
      <section className="bg-card text-card-foreground rounded-2xl border p-5 shadow-sm sm:p-7">
        <p className="text-action-link text-sm font-semibold dark:text-violet-300">
          Najlepsze dopasowanie
        </p>
        <h2 className="mt-1 text-2xl font-bold wrap-anywhere sm:text-3xl">
          {recommendations.recommendation.primaryPath}
        </h2>
        <p className="mt-2 max-w-3xl leading-relaxed wrap-anywhere">
          {recommendations.recommendation.justification}
        </p>
        {recommendations.recommendation.nextSteps.length > 0 && (
          <div className="mt-5 border-t pt-4">
            <h3 className="font-semibold">Kolejne kroki</h3>
            <ol className="mt-3 space-y-2">
              {recommendations.recommendation.nextSteps.map((step, index) => (
                <li className="flex items-start gap-3 wrap-anywhere" key={index}>
                  <span
                    aria-hidden
                    className="grid size-6 shrink-0 place-items-center rounded-full bg-violet-100 text-sm font-semibold text-violet-800 dark:bg-violet-400/15 dark:text-violet-200"
                  >
                    {index + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>
          </div>
        )}
        {recommendations.recommendation.longTermGoal && (
          <div className="mt-5 border-t pt-4">
            <h3 className="font-semibold">Cel długoterminowy</h3>
            <p className="mt-1 wrap-anywhere">{recommendations.recommendation.longTermGoal}</p>
          </div>
        )}
      </section>
      {recommendations.careerPaths.length > 0 && (
        <h2 className="text-xl font-semibold">Ścieżki kariery i oferty pracy</h2>
      )}
      {recommendations.careerPaths.map((path: CareerPath, index: number) => (
        <CareerPathSection
          key={path.id}
          path={path}
          index={index}
          matchResult={matchByName.get(path.careerName.trim().toLowerCase())}
          offersLoading={isOffersLoading}
          offersError={offersError}
        />
      ))}

      <div className="flex justify-center">
        <Button
          type="button"
          variant="outline"
          className="h-auto min-h-11 whitespace-normal"
          onClick={() => setIsConfirmDialogOpen(true)}
        >
          Wygeneruj nową rekomendację
        </Button>
      </div>
      <ServiceCostConfirmationDialog
        open={isConfirmDialogOpen}
        onOpenChange={setIsConfirmDialogOpen}
        icon={BriefcaseBusiness}
        title="Wygenerować nowe rekomendacje?"
        tokenCost={ASSISTANT_RECOMMENDATIONS_PRICE}
        actionLabel="Generuj"
        pendingLabel="Generowanie..."
        errorBackLabel="Wróć do Asystenta"
        statusLabel="Trwa generowanie nowych rekomendacji."
        errorMessage="Nie udało się potwierdzić wyniku generowania. Sprawdź, czy nowe rekomendacje nie zostały już zapisane."
        onConfirm={handleGenerateNewRecommendations}
      />
    </div>
  );
}
