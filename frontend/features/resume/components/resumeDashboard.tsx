'use client';
import {
  AlertTriangle,
  ArrowRight,
  BriefcaseBusiness,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

import { ReadError } from '@/components/SupportComponents/ReadState';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import { CV_LIST_PATH, TOOL_DESTINATIONS } from '@/features/auth/tool-destination';
import { useTokenBalanceContext } from '@/features/billing/components/SubscriptionTokenProvider';
import { GridBackgroundDemo } from '@/features/market-analysis/components/GridBackgroundDemo';
import { ai_magic } from '@/features/marketing/constants';
import { GENERATE_CV_FROM_PROFILE_PRICE, TAILOR_CV_PRICE } from '@/features/resume/constants';
import { CvLimits, CvListItemDto } from '@/lib/types/cv';
import type { MatchedCvOffer } from '@/lib/types/jobOffers';

import { useResumeDashboardActions } from '../hooks/useResumeDashboardActions';

interface ResumeDashboardProps {
  initialCvs: CvListItemDto[];
  initialLimits: CvLimits | null;
  autoOpenCreateDialog?: boolean;
  initialOffer?: MatchedCvOffer | null;
}

type CreateCvSetup = 'choose-method' | 'job-offer' | 'confirm-cost' | 'limit-reached';

/** Czas znikania starej treści — musi być równy klasie duration-200 na wrapperze treści. */
const FADE_MS = 200;
/** Wspólny easing dla resize'u kontenera (wolne wyjście, miękkie dojście). */
const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
/** Czas animacji wyjścia Radixa — reset stanu czeka, żeby nie mignął pierwszy krok. */
const EXIT_MS = 220;

const ResumeDashboard = ({
  initialCvs,
  initialLimits,
  autoOpenCreateDialog = false,
  initialOffer = null,
}: ResumeDashboardProps) => {
  const router = useRouter();
  const [showLimitDialog, setShowLimitDialog] = useState(false);
  const [showCreateCvDialog, setShowCreateCvDialog] = useState(false);

  // Stan docelowy — steruje szerokością/paddingiem modala i zmienia się natychmiast.
  const [createCvSetup, setCreateCvSetup] = useState<CreateCvSetup>('choose-method');
  // Stan renderowany — podmieniany dopiero wtedy, gdy treść jest już niewidoczna.
  const [renderedSetup, setRenderedSetup] = useState<CreateCvSetup>('choose-method');
  const [isContentVisible, setIsContentVisible] = useState(true);
  const [contentHeight, setContentHeight] = useState<number>();

  // Ref jako state, nie useRef: Radix montuje treść w portalu dopiero po pierwszym
  // commicie, więc useLayoutEffect trafiałby na null i nigdy nie zmierzył wysokości.
  const [contentNode, setContentNode] = useState<HTMLDivElement | null>(null);
  const fadeTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resetTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [sourceCvId, setSourceCvId] = useState('');
  const [jobOfferForm, setJobOfferForm] = useState({
    targetPosition: '',
    jobDescription: '',
  });
  const [insufficientTokensDetected, setInsufficientTokensDetected] = useState(false);
  const [offerCheckError, setOfferCheckError] = useState<
    'offer-unavailable' | 'offer-check-failed' | 'source-unavailable' | null
  >(null);
  const [generateSubmitError, setGenerateSubmitError] = useState(false);
  const jobOfferTitleRef = useRef<HTMLHeadingElement>(null);
  const costTitleRef = useRef<HTMLHeadingElement>(null);
  const limitTitleRef = useRef<HTMLHeadingElement>(null);
  const upgradeButtonRef = useRef<HTMLAnchorElement>(null);
  const rejectedBillingSnapshotRef = useRef<string | null>(null);
  const generateLockRef = useRef(false);
  const { tokenBalance, subscriptionStatus, hasActiveSubscription } = useTokenBalanceContext();
  const {
    handleDeleteResume,
    handleCreateResume,
    handleGenerateResume,
    deletingId,
    isCreating,
    isGenerating,
  } = useResumeDashboardActions();
  const cvs = initialCvs;
  const limits = initialLimits;

  const sourceCv = cvs.find((cv) => cv.id === sourceCvId);
  const generationPrice = sourceCvId ? TAILOR_CV_PRICE : GENERATE_CV_FROM_PROFILE_PRICE;
  const sourceUnavailable = !!sourceCvId && !sourceCv;
  const offerTooLong =
    jobOfferForm.targetPosition.length > 100 || jobOfferForm.jobDescription.length > 15000;

  // BillingService zwalnia z opłaty subskrypcję aktywną i w okresie próbnym (HasPremiumAccess).
  const hasUnlimitedGeneration = hasActiveSubscription;
  const hasConfirmedUnlimitedGeneration = hasUnlimitedGeneration && !insufficientTokensDetected;
  const hasEnoughTokens =
    hasConfirmedUnlimitedGeneration ||
    (!insufficientTokensDetected && tokenBalance >= generationPrice);
  const billingSnapshot = `${subscriptionStatus}:${tokenBalance}`;
  const hasReachedCvLimit = Boolean(
    limits && (!limits.canCreateNew || limits.currentCount >= limits.maxLimit)
  );

  /**
   * Przejście między krokami modala:
   * 1. treść znika (opacity + lekki lift),
   * 2. równolegle kontener animuje max-width / padding / height,
   * 3. po zakończeniu fade-outu podmieniamy treść „pod zasłoną",
   * 4. nowa treść pojawia się ze staggerem na polach formularza.
   */
  const goToSetup = (next: CreateCvSetup) => {
    if (next === renderedSetup) return;

    setIsContentVisible(false);
    setCreateCvSetup(next);

    if (fadeTimeout.current) clearTimeout(fadeTimeout.current);
    fadeTimeout.current = setTimeout(() => {
      setRenderedSetup(next);
      // Podwójna ramka: pozwala przeglądarce zamalować nową treść w stanie ukrytym,
      // zanim włączymy fade-in (bez tego przejście zostałoby pominięte).
      requestAnimationFrame(() => requestAnimationFrame(() => setIsContentVisible(true)));
    }, FADE_MS);
  };

  useEffect(
    () => () => {
      if (fadeTimeout.current) clearTimeout(fadeTimeout.current);
      if (resetTimeout.current) clearTimeout(resetTimeout.current);
    },
    []
  );

  // Mierzymy realną wysokość treści — bez tego nie da się animować height z auto.
  useLayoutEffect(() => {
    if (!contentNode) return;

    const update = () => setContentHeight(contentNode.scrollHeight);
    update();

    // Pierwsze otwarcie potrafi mierzyć fallbackowym fontem — mierzymy ponownie po dociągnięciu.
    document.fonts?.ready.then(update).catch(() => {});

    const observer = new ResizeObserver(update);
    observer.observe(contentNode);
    return () => observer.disconnect();
  }, [contentNode, renderedSetup]);

  useEffect(() => {
    if (showCreateCvDialog && renderedSetup === 'job-offer' && isContentVisible) {
      jobOfferTitleRef.current?.focus();
    }
  }, [isContentVisible, renderedSetup, showCreateCvDialog]);

  useEffect(() => {
    if (
      showCreateCvDialog &&
      renderedSetup === 'confirm-cost' &&
      isContentVisible &&
      hasEnoughTokens
    ) {
      costTitleRef.current?.focus();
    }
  }, [hasEnoughTokens, isContentVisible, renderedSetup, showCreateCvDialog]);

  useEffect(() => {
    if (showCreateCvDialog && renderedSetup === 'limit-reached' && isContentVisible) {
      limitTitleRef.current?.focus();
    }
  }, [isContentVisible, renderedSetup, showCreateCvDialog]);

  useEffect(() => {
    if (
      showCreateCvDialog &&
      renderedSetup === 'confirm-cost' &&
      isContentVisible &&
      !hasEnoughTokens
    ) {
      upgradeButtonRef.current?.focus();
    }
  }, [hasEnoughTokens, isContentVisible, renderedSetup, showCreateCvDialog]);

  useEffect(() => {
    if (
      insufficientTokensDetected &&
      rejectedBillingSnapshotRef.current &&
      rejectedBillingSnapshotRef.current !== billingSnapshot
    ) {
      rejectedBillingSnapshotRef.current = null;
      setInsufficientTokensDetected(false);
    }
  }, [billingSnapshot, insufficientTokensDetected]);

  useEffect(() => {
    if (!showCreateCvDialog || hasEnoughTokens) return;
    // The pricing link opens a separate tab so the offer stays in this form.
    const refreshBalance = () => router.refresh();
    window.addEventListener('focus', refreshBalance);
    return () => window.removeEventListener('focus', refreshBalance);
  }, [hasEnoughTokens, router, showCreateCvDialog]);

  const resetCreateCvState = () => {
    if (fadeTimeout.current) clearTimeout(fadeTimeout.current);
    setCreateCvSetup('choose-method');
    setRenderedSetup('choose-method');
    setIsContentVisible(true);
    setContentHeight(undefined);
    setOfferCheckError(null);
    setSourceCvId('');
    setJobOfferForm({
      targetPosition: '',
      jobDescription: '',
    });
    setInsufficientTokensDetected(false);
    setGenerateSubmitError(false);
    rejectedBillingSnapshotRef.current = null;
    generateLockRef.current = false;
  };

  const handleCreateCvDialogChange = (open: boolean) => {
    if (!open && isGenerating) return;

    setShowCreateCvDialog(open);
    if (resetTimeout.current) clearTimeout(resetTimeout.current);

    if (open) {
      // Ponowne otwarcie przed końcem animacji wyjścia — czyścimy od razu.
      resetCreateCvState();
    } else {
      // Radix trzyma treść zamontowaną przez czas animacji wyjścia; reset przed
      // jej końcem pokazałby na moment pierwszy krok.
      resetTimeout.current = setTimeout(resetCreateCvState, EXIT_MS);
    }
  };

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString('pl-PL', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour12: false,
    });
  };

  const getCvBadgeInfo = (createdAt: string, lastModifiedAt: string) => {
    const created = new Date(createdAt);
    const modified = new Date(lastModifiedAt);
    const now = new Date();

    const daysSinceCreated = (now.getTime() - created.getTime()) / (24 * 60 * 60 * 1000);
    const daysSinceModified = (now.getTime() - modified.getTime()) / (24 * 60 * 60 * 1000);
    const timeBetweenCreatedAndModified = (modified.getTime() - created.getTime()) / (60 * 1000); // w minutach

    // Nowe: utworzone max 3 dni temu I nie było znacząco modyfikowane
    if (daysSinceCreated <= 3 && timeBetweenCreatedAndModified < 30) {
      return { label: 'Nowe', variant: 'new' };
    }

    // Zaktualizowane: modyfikowane w ciągu ostatnich 2 dni
    if (daysSinceModified <= 2 && timeBetweenCreatedAndModified >= 30) {
      return { label: 'Zaktualizowano', variant: 'updated' };
    }

    return null;
  };

  const handleNewResumeClick = () => {
    if (hasReachedCvLimit) {
      setShowLimitDialog(true);
    } else {
      handleCreateCvDialogChange(true);
    }
  };

  const handleRequestGenerate = () => {
    if (
      offerCheckError === 'offer-unavailable' ||
      !hasEnoughTokens ||
      sourceUnavailable ||
      offerTooLong ||
      isGenerating ||
      !jobOfferForm.targetPosition.trim() ||
      !jobOfferForm.jobDescription.trim()
    )
      return;

    setGenerateSubmitError(false);
    goToSetup('confirm-cost');
  };

  const handleConfirmGenerate = async () => {
    if (
      generateLockRef.current ||
      isGenerating ||
      !hasEnoughTokens ||
      sourceUnavailable ||
      offerTooLong
    )
      return;
    generateLockRef.current = true;
    setOfferCheckError(null);
    setGenerateSubmitError(false);
    let completed = false;

    try {
      const result = await handleGenerateResume({
        targetPosition: jobOfferForm.targetPosition,
        jobDescription: jobOfferForm.jobDescription,
        ...(sourceCvId ? { sourceCvId } : {}),
        ...(initialOffer ? { offerId: initialOffer.id } : {}),
      });

      if (result === 'success') {
        completed = true;
        handleCreateCvDialogChange(false);
        return;
      }

      if (
        result === 'offer-unavailable' ||
        result === 'offer-check-failed' ||
        result === 'source-unavailable'
      ) {
        setOfferCheckError(result);
        goToSetup('job-offer');
        return;
      }

      if (result === 'insufficient-tokens') {
        rejectedBillingSnapshotRef.current = billingSnapshot;
        setInsufficientTokensDetected(true);
        return;
      }

      if (result === 'limit-reached') {
        goToSetup('limit-reached');
        return;
      }

      setGenerateSubmitError(true);
    } catch {
      setGenerateSubmitError(true);
    } finally {
      if (!completed) generateLockRef.current = false;
    }
  };

  const methodClass =
    'flex w-full items-center gap-3 rounded-2xl border border-white/15 bg-white/5 p-4 text-left text-white transition-colors enabled:cursor-pointer enabled:hover:border-violet-300 enabled:hover:bg-violet-400/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300 disabled:opacity-60 sm:gap-4 sm:p-5';

  const handleUpgradeTokens = () => {
    handleCreateCvDialogChange(false);
    router.push('/pricing');
  };

  const hasHandledAutoOpen = useRef(false);

  // Wejście z karty oferty (?create=1) — otwieramy ten sam modal co „Stwórz nowe".
  useEffect(() => {
    if (!autoOpenCreateDialog || !limits || hasHandledAutoOpen.current) return;
    hasHandledAutoOpen.current = true;

    // Keep an offer deep link until dismissal so a refresh can revalidate it.
    if (!initialOffer) router.replace(CV_LIST_PATH, { scroll: false });

    if (hasReachedCvLimit) {
      setShowLimitDialog(true);
      return;
    }

    handleCreateCvDialogChange(true);
    if (initialOffer) {
      setSourceCvId((cvs.find((cv) => cv.isDefault) ?? cvs[0])?.id ?? '');
      setJobOfferForm({
        targetPosition: initialOffer.title,
        jobDescription: initialOffer.description,
      });
      setCreateCvSetup('job-offer');
      setRenderedSetup('job-offer');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoOpenCreateDialog, hasReachedCvLimit, limits, router, initialOffer]);

  const EmptyState = () => (
    <div className="col-span-full flex h-100 flex-col items-center justify-center rounded-xl border border-dashed">
      <FileText className="text-muted-foreground mb-4 h-12 w-12" />
      <h3 className="mb-2 text-lg font-medium">Brak CV</h3>
      <p className="text-muted-foreground mb-4 max-w-sm px-4 text-center text-sm">
        Rozpocznij tworzenie swojego pierwszego CV, klikając przycisk poniżej.
      </p>
      <Button className="gap-2" onClick={handleNewResumeClick} disabled={isCreating || !limits}>
        <Plus className="h-4 w-4" />
        {isCreating ? 'Tworzenie...' : 'Stwórz CV'}
      </Button>
    </div>
  );

  return (
    <div className="min-h-screen">
      <div className="font-grotesk relative">
        <GridBackgroundDemo />
        <div className="relative z-10 w-full">
          <div className="container mx-auto">
            <div className="flex flex-col gap-10">
              {/* Header Section */}
              <div className="flex flex-col items-start gap-4">
                <div className="flex items-center gap-4">
                  {limits && (
                    <Badge variant="secondary">
                      {limits.currentCount}/{limits.maxLimit}
                    </Badge>
                  )}
                  {cvs.length > 0 && (
                    <Button
                      variant="outline"
                      className="gap-2"
                      onClick={handleNewResumeClick}
                      disabled={isCreating || !limits}
                    >
                      <Plus className="h-4 w-4" />
                      {isCreating ? 'Tworzenie...' : 'Stwórz nowe'}
                    </Button>
                  )}
                </div>
                <div className="flex flex-col gap-2">
                  <h1 className="font-regular max-w-xl text-left text-3xl tracking-tighter md:text-5xl">
                    Twoje CV
                  </h1>
                  <p className="text-muted-foreground max-w-xl text-left text-lg leading-relaxed tracking-tight lg:max-w-lg">
                    {limits
                      ? `Możesz zapisać do ${limits.maxLimit} CV w swoim aktualnym planie.`
                      : 'Zarządzaj swoimi profesjonalnymi CV i śledź swoje aplikacje.'}
                  </p>
                </div>
              </div>

              {!limits && (
                <ReadError
                  title="Nie udało się sprawdzić limitu CV"
                  description="Możesz otwierać istniejące dokumenty. Przed utworzeniem nowego CV ponów sprawdzanie limitu."
                />
              )}
              {/* Content Section */}
              <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
                {cvs.length === 0 ? (
                  limits ? (
                    <EmptyState />
                  ) : null
                ) : (
                  <>
                    {cvs.map((cv) => (
                      <article
                        key={cv.id}
                        className="group bg-background relative flex h-100 min-w-0 flex-col gap-2 rounded-xl border p-4 transition-shadow hover:shadow-lg"
                      >
                        <div className="flex h-full flex-col rounded-md border">
                          <div className="bg-muted relative mb-2 h-1/2 rounded-tl-md rounded-tr-md">
                            {/* Badge - conditionally rendered based on CV status */}
                            {(() => {
                              const badgeInfo = getCvBadgeInfo(cv.createdAt, cv.lastModifiedAt);
                              return badgeInfo ? (
                                <div className="absolute top-0 right-0 p-2">
                                  <Badge
                                    className={
                                      badgeInfo.variant === 'new'
                                        ? 'bg-white text-black hover:bg-white'
                                        : 'bg-white text-black hover:bg-white'
                                    }
                                  >
                                    {badgeInfo.label}
                                  </Badge>
                                </div>
                              ) : null;
                            })()}

                            {/* Delete Button */}
                            <div className="absolute top-0 left-0 z-10 p-2">
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <button
                                    type="button"
                                    aria-label={`Usuń CV „${cv.name}”`}
                                    className="bg-background text-foreground flex size-11 cursor-pointer items-center justify-center rounded-lg border opacity-0 shadow-sm transition-colors group-focus-within:opacity-100 group-hover:opacity-100 hover:bg-red-700 hover:text-white focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 dark:focus-visible:outline-violet-300 [@media(hover:none)]:opacity-100"
                                  >
                                    <Trash2 size={16} className="transition-all hover:scale-110" />
                                  </button>
                                </AlertDialogTrigger>
                                <AlertDialogContent className="font-grotesk wrap-anywhere">
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Usunąć CV „{cv.name}”?</AlertDialogTitle>
                                    <AlertDialogDescription className="text-foreground/80">
                                      Dokument zostanie trwale usunięty. Tej operacji nie można
                                      cofnąć.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Zachowaj CV</AlertDialogCancel>
                                    <AlertDialogAction
                                      className="bg-red-700 text-white hover:bg-red-800"
                                      disabled={!!deletingId}
                                      onClick={(e) => {
                                        e.preventDefault();
                                        handleDeleteResume(cv.id);
                                      }}
                                    >
                                      {deletingId === cv.id ? 'Usuwanie…' : 'Usuń CV'}
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </div>

                            {/* Preview Area */}
                            <div className="flex h-full items-center justify-center overflow-hidden">
                              <FileText className="text-muted-foreground/50 h-52 w-52 translate-y-1/2 transition-all group-hover:translate-y-1/3" />
                            </div>
                          </div>

                          {/* Card Content */}
                          <div className="flex-1 p-4">
                            <h3 className="line-clamp-1 text-xl tracking-tight">{cv.name}</h3>
                            <p className="text-foreground/75 line-clamp-2 text-base">
                              {cv.targetPosition || 'Nie określono stanowiska docelowego'}
                            </p>
                          </div>

                          <Separator className="w-full" />

                          {/* Card Actions */}
                          <div className="flex min-h-18 flex-row items-center justify-between p-4">
                            <Button asChild size="sm">
                              <Link
                                href={`/resume/${cv.id}`}
                                prefetch={false}
                                aria-label={`Edytuj CV „${cv.name}”`}
                                className="after:absolute after:inset-0 after:rounded-xl focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-violet-700 dark:focus-visible:after:outline-violet-300"
                              >
                                Edytuj
                              </Link>
                            </Button>
                            <div className="flex flex-row items-center justify-center gap-2">
                              <Clock className="text-muted-foreground h-4 w-4" />
                              <p className="text-foreground/75 text-sm font-semibold">
                                {cv.lastModifiedAt
                                  ? `Edytowano ${formatDateTime(cv.lastModifiedAt)}`
                                  : 'Utworzono niedawno'}
                              </p>
                            </div>
                          </div>
                        </div>
                      </article>
                    ))}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Limit Reached Alert Dialog */}
      <AlertDialog
        open={showLimitDialog}
        onOpenChange={(open) => {
          setShowLimitDialog(open);
          if (!open && initialOffer) router.replace(CV_LIST_PATH, { scroll: false });
        }}
      >
        <AlertDialogContent className="font-grotesk">
          <AlertDialogHeader>
            <AlertDialogTitle>Osiągnąłeś limit CV dla swojego planu</AlertDialogTitle>
            <AlertDialogDescription>
              Usuń nieaktualne CV lub podnieś swój plan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Anuluj</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                window.location.href = '/pricing';
              }}
            >
              Podnieś
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog
        open={showCreateCvDialog}
        onOpenChange={(open) => {
          if (!open && initialOffer && !isGenerating)
            router.replace(CV_LIST_PATH, { scroll: false });
          handleCreateCvDialogChange(open);
        }}
      >
        <DialogContent
          style={{ transitionTimingFunction: EASE }}
          aria-busy={isGenerating}
          onEscapeKeyDown={(event) => {
            if (isGenerating) event.preventDefault();
          }}
          onInteractOutside={(event) => {
            if (isGenerating) event.preventDefault();
          }}
          className={`font-poppins max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] content-start gap-0 overflow-y-auto rounded-3xl border-0 bg-[#17181d] pt-12 text-white transition-[max-width,padding] duration-500 motion-reduce:transition-none [&>button]:top-5 [&>button]:right-5 [&>button]:text-white/60 [&>button]:opacity-100 [&>button:hover]:text-white [&>button>svg]:size-6 ${
            createCvSetup === 'choose-method'
              ? 'max-w-150 px-5 pb-6 sm:max-w-150 sm:px-9 sm:pb-9'
              : 'max-w-[860px] px-8 pb-12 sm:max-w-[860px] sm:px-20'
          } ${isGenerating ? '[&>button]:pointer-events-none [&>button]:opacity-30' : ''}`}
        >
          {/* Warstwa 1: animowana wysokość kontenera */}
          <div
            className="w-full overflow-hidden transition-[height] duration-500 motion-reduce:transition-none"
            style={{
              height: contentHeight !== undefined ? `${contentHeight}px` : undefined,
              transitionTimingFunction: EASE,
            }}
          >
            {/* Warstwa 2: fade-out / fade-in treści */}
            <div
              ref={setContentNode}
              className={`w-full transition-[opacity,transform] duration-200 ease-out motion-reduce:transition-none ${
                isContentVisible ? 'translate-y-0 opacity-100' : '-translate-y-1 opacity-0'
              }`}
            >
              {renderedSetup === 'choose-method' ? (
                <>
                  <DialogHeader className="flex w-full items-center gap-2 text-center sm:text-center">
                    <DialogTitle className="text-[22px] leading-tight font-normal text-white">
                      Jak chcesz utworzyć CV?
                    </DialogTitle>
                    <DialogDescription className="text-[14px] leading-relaxed font-light text-white/75">
                      Wybierz sposób tworzenia. Każde CV możesz później edytować i pobrać jako PDF.
                    </DialogDescription>
                  </DialogHeader>

                  <div className="mt-6 grid w-full gap-3">
                    <button
                      type="button"
                      onClick={handleCreateResume}
                      disabled={isCreating}
                      className={methodClass}
                    >
                      <FileText aria-hidden className="size-6 shrink-0 text-violet-300" />
                      <span className="flex-1">
                        <span className="block font-medium">
                          {isCreating ? 'Tworzenie…' : 'Stwórz puste CV'}
                        </span>
                        <span className="mt-1 block text-sm text-violet-200">
                          Bez opłat i bez profilu
                        </span>
                      </span>
                      <ChevronRight className="size-5 shrink-0" aria-hidden />
                    </button>

                    {hasEnoughTokens ? (
                      <button
                        type="button"
                        className={methodClass}
                        disabled={isCreating}
                        onClick={() => goToSetup('job-offer')}
                      >
                        <Sparkles aria-hidden className="size-6 shrink-0 text-violet-300" />
                        <span className="flex-1">
                          <span className="block font-medium">
                            Wygeneruj CV pod konkretną ofertę
                          </span>
                          <span className="mt-1 block text-sm text-violet-200">
                            {hasConfirmedUnlimitedGeneration
                              ? 'W ramach subskrypcji, bez zużycia tokenów'
                              : `Koszt AI: ${generationPrice} tokenów. Masz ${tokenBalance}.`}
                          </span>
                        </span>
                        <ChevronRight className="size-5 shrink-0" aria-hidden />
                      </button>
                    ) : (
                      <div className={methodClass}>
                        <Sparkles
                          aria-hidden
                          className="size-6 shrink-0 self-start text-violet-300"
                        />
                        <div>
                          <p className="font-medium">CV z profilu pod ofertę pracy</p>
                          <p className="mt-1 text-sm text-white/80">
                            Potrzebujesz {generationPrice} tokenów. Masz {tokenBalance}.
                          </p>
                          <Link
                            href="/pricing"
                            className="mt-2 inline-flex min-h-11 items-center gap-1 text-sm font-medium text-violet-200 underline underline-offset-4"
                          >
                            Zobacz opcje <ArrowRight aria-hidden className="size-4" />
                          </Link>
                        </div>
                      </div>
                    )}
                  </div>
                </>
              ) : renderedSetup === 'job-offer' ? (
                <>
                  <DialogHeader className="flex w-full items-center gap-2 text-center sm:text-center">
                    <DialogTitle
                      ref={jobOfferTitleRef}
                      tabIndex={-1}
                      className="text-[28px] leading-tight font-normal text-white focus:outline-none"
                    >
                      Wygeneruj CV pod ofertę
                    </DialogTitle>
                    <DialogDescription className="max-w-xl text-[15px] leading-relaxed font-light text-white/75">
                      {initialOffer ? (
                        <span className="block wrap-anywhere">
                          {[initialOffer.companyName, initialOffer.sourceLabel ?? 'Oferty doradcy']
                            .filter(Boolean)
                            .join(' · ')}
                        </span>
                      ) : (
                        'Uzupełnij stanowisko i opis oferty.'
                      )}
                      <span className="mt-1 block font-medium text-violet-200">
                        {hasConfirmedUnlimitedGeneration
                          ? 'W ramach subskrypcji, bez zużycia tokenów'
                          : `Potrzebujesz ${generationPrice} tokenów. Masz ${tokenBalance}.`}
                      </span>
                    </DialogDescription>
                  </DialogHeader>

                  <div className="mt-6 grid gap-5">
                    {offerCheckError && (
                      <div
                        role="alert"
                        className="rounded-xl border border-amber-300/30 p-3 text-sm text-amber-100"
                      >
                        {offerCheckError === 'offer-unavailable' ? (
                          <>
                            Oferta nie jest już dostępna.{' '}
                            <Link href={TOOL_DESTINATIONS['/assistant']} className="underline">
                              Wróć do ofert pracy
                            </Link>
                          </>
                        ) : offerCheckError === 'source-unavailable' ? (
                          'Nie udało się odczytać wybranego CV. Sprawdź dokument lub wybierz inne źródło.'
                        ) : (
                          'Nie udało się potwierdzić dostępności oferty. Spróbuj ponownie za chwilę.'
                        )}{' '}
                        Generowanie nie zostało uruchomione.
                      </div>
                    )}
                    {initialOffer && (cvs.length > 0 || sourceUnavailable) && (
                      <div className="grid min-w-0 gap-2">
                        <Label htmlFor="source-cv" className="text-white/80">
                          Na podstawie czego utworzyć CV?
                        </Label>
                        <select
                          id="source-cv"
                          value={sourceCvId}
                          onChange={(event) => {
                            setSourceCvId(event.target.value);
                            if (offerCheckError === 'source-unavailable') setOfferCheckError(null);
                          }}
                          className="h-12 w-full min-w-0 rounded-xl bg-[#292a30] px-4 text-white focus-visible:ring-2 focus-visible:ring-violet-300"
                        >
                          {sourceUnavailable && (
                            <option value={sourceCvId} disabled>
                              Dokument niedostępny
                            </option>
                          )}
                          {cvs.map((cv) => (
                            <option key={cv.id} value={cv.id}>
                              {cv.name}
                              {cv.isDefault ? ' (domyślne)' : ''}
                            </option>
                          ))}
                          <option value="">Mój profil w Vocare</option>
                        </select>
                        <p role="status" className="text-sm text-white/75">
                          {sourceUnavailable
                            ? 'Wybierz inne CV lub profil.'
                            : sourceCv
                              ? 'Dopasujemy kopię. Oryginalne CV pozostanie bez zmian.'
                              : 'Utworzymy nowy dokument z danych w profilu.'}
                        </p>
                      </div>
                    )}
                    {initialOffer && !cvs.length && !sourceUnavailable && (
                      <p className="text-sm text-white/75">
                        Utworzymy nowe CV z danych w Twoim profilu.
                      </p>
                    )}
                    {initialOffer?.previewOnly && (
                      <p role="status" className="text-sm text-amber-200">
                        Brakuje pełnej treści ogłoszenia. Sprawdź i uzupełnij opis przed
                        zatwierdzeniem.
                      </p>
                    )}
                    {offerTooLong && (
                      <p role="alert" className="text-sm text-amber-200">
                        Skróć tytuł do 100 znaków i opis do 15 000 znaków.
                      </p>
                    )}
                    <div
                      className={`grid gap-2 transition-[opacity,transform] duration-400 ease-out motion-reduce:transition-none ${
                        isContentVisible ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
                      }`}
                      style={{ transitionDelay: isContentVisible ? '120ms' : '0ms' }}
                    >
                      <Label htmlFor="target-position" className="text-white/80">
                        Tytuł stanowiska
                      </Label>
                      <Input
                        id="target-position"
                        value={jobOfferForm.targetPosition}
                        onChange={(event) =>
                          setJobOfferForm((current) => ({
                            ...current,
                            targetPosition: event.target.value,
                          }))
                        }
                        placeholder="Frontend Developer"
                        maxLength={100}
                        className="h-14 rounded-2xl border-0 bg-[#292a30] px-5 text-white placeholder:text-white/60 dark:bg-[#292a30]"
                      />
                    </div>

                    <div
                      className={`grid gap-2 transition-[opacity,transform] duration-400 ease-out motion-reduce:transition-none ${
                        isContentVisible ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
                      }`}
                      style={{ transitionDelay: isContentVisible ? '200ms' : '0ms' }}
                    >
                      <Label htmlFor="job-description" className="text-white/80">
                        Opis oferty
                      </Label>
                      <Textarea
                        id="job-description"
                        value={jobOfferForm.jobDescription}
                        onChange={(event) =>
                          setJobOfferForm((current) => ({
                            ...current,
                            jobDescription: event.target.value,
                          }))
                        }
                        placeholder="Wklej tutaj treść oferty pracy..."
                        maxLength={15000}
                        className="field-sizing-fixed h-36 min-h-36 resize-y overflow-y-auto rounded-2xl border-0 bg-[#292a30] px-5 py-4 text-white placeholder:text-white/60 focus-visible:ring-2 focus-visible:ring-violet-300 dark:bg-[#292a30]"
                      />
                    </div>

                    <div
                      className={`mt-2 flex flex-col-reverse gap-3 transition-[opacity,transform] duration-400 ease-out motion-reduce:transition-none sm:flex-row sm:justify-end sm:gap-4 ${
                        isContentVisible ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
                      }`}
                      style={{ transitionDelay: isContentVisible ? '280ms' : '0ms' }}
                    >
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => goToSetup('choose-method')}
                        disabled={isGenerating}
                        className="h-12 w-full min-w-36 border-white/30 bg-transparent text-white hover:bg-white/5 hover:text-white sm:w-auto"
                      >
                        Anuluj
                      </Button>
                      {!hasEnoughTokens ? (
                        <Button
                          asChild
                          className="h-12 w-full bg-[#6741ca] text-white hover:bg-[#5733b9] sm:w-auto"
                        >
                          <a href="/pricing" target="_blank" rel="noopener noreferrer">
                            Zobacz opcje <span className="sr-only">(otwiera nową kartę)</span>
                            <ArrowRight aria-hidden />
                          </a>
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          onClick={handleRequestGenerate}
                          disabled={
                            isGenerating ||
                            sourceUnavailable ||
                            offerTooLong ||
                            offerCheckError === 'offer-unavailable' ||
                            !jobOfferForm.targetPosition.trim() ||
                            !jobOfferForm.jobDescription.trim()
                          }
                          className="h-12 w-full min-w-36 bg-[#6741ca] text-white hover:bg-[#5733b9] sm:w-auto"
                        >
                          {isGenerating ? 'Generowanie...' : 'Stwórz CV'}
                          {!isGenerating && <ChevronRight />}
                        </Button>
                      )}
                    </div>
                  </div>
                </>
              ) : renderedSetup === 'confirm-cost' ? (
                <>
                  <DialogHeader className="flex w-full items-center gap-3 text-center sm:text-center">
                    <div className="mb-2 flex size-14 items-center justify-center rounded-full bg-[#686fde]/15 text-[#9da3ff]">
                      <BriefcaseBusiness aria-hidden="true" className="size-7" />
                    </div>
                    <DialogTitle
                      ref={costTitleRef}
                      tabIndex={-1}
                      className="text-[26px] leading-tight font-normal text-white focus:outline-none"
                    >
                      Wygenerować CV pod ofertę?
                    </DialogTitle>
                    <DialogDescription className="max-w-xl text-[15px] leading-relaxed font-light text-white/70">
                      {initialOffer && (
                        <span className="mb-2 block wrap-anywhere">
                          {jobOfferForm.targetPosition} ·{' '}
                          {sourceCv ? `Kopia CV „${sourceCv.name}”` : 'Nowe CV z profilu'}
                        </span>
                      )}
                      {sourceUnavailable ? (
                        'Wybrany dokument jest niedostępny. Wróć i wybierz inny.'
                      ) : !hasEnoughTokens ? (
                        'Sprawdź dostępne pakiety. Wpisana oferta pozostanie w tej karcie.'
                      ) : hasConfirmedUnlimitedGeneration ? (
                        <>Masz aktywną subskrypcję, więc ta akcja nie wykorzysta żadnych tokenów.</>
                      ) : (
                        <>
                          Zostanie pobrane{' '}
                          <strong className="font-medium text-[#9da3ff]">
                            {generationPrice} tokenów
                          </strong>{' '}
                          z Twojego konta.
                        </>
                      )}
                    </DialogDescription>
                  </DialogHeader>

                  {!hasEnoughTokens && (
                    <div
                      role="alert"
                      className="mt-6 rounded-2xl border border-red-400/20 bg-red-400/10 px-5 py-4 text-center text-sm font-light text-red-50"
                    >
                      {insufficientTokensDetected
                        ? `Saldo tokenów zmieniło się. Potrzebujesz ${generationPrice} tokenów, aby wygenerować CV.`
                        : `Niewystarczające saldo (${tokenBalance}/${generationPrice} tokenów)`}
                    </div>
                  )}

                  {generateSubmitError && (
                    <div
                      role="alert"
                      className="mt-6 rounded-2xl border border-red-400/20 bg-red-400/10 px-5 py-4 text-center text-sm font-light text-red-50"
                    >
                      Nie udało się potwierdzić wyniku operacji. Przed ponowną próbą sprawdź listę
                      CV - nowa pozycja mogła już zostać zapisana.
                    </div>
                  )}

                  {isGenerating && (
                    <p role="status" className="sr-only">
                      Trwa generowanie CV pod ofertę.
                    </p>
                  )}

                  <div className="mt-8 flex flex-col-reverse justify-center gap-3 sm:flex-row sm:gap-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() =>
                        generateSubmitError
                          ? handleCreateCvDialogChange(false)
                          : goToSetup('job-offer')
                      }
                      disabled={isGenerating}
                      className="h-12 w-full min-w-32 border-white/30 bg-transparent text-white hover:bg-white/5 hover:text-white sm:w-auto"
                    >
                      {!generateSubmitError && <ChevronLeft aria-hidden="true" />}
                      {generateSubmitError ? 'Wróć do dashboardu' : 'Wróć'}
                    </Button>

                    {generateSubmitError ? null : !hasEnoughTokens ? (
                      <Button
                        asChild
                        className="h-12 w-full min-w-44 bg-[#6741ca] text-white hover:bg-[#5733b9] sm:w-auto"
                      >
                        <a
                          ref={upgradeButtonRef}
                          href="/pricing"
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Zobacz opcje <span className="sr-only">(otwiera nową kartę)</span>
                          <ArrowRight aria-hidden="true" />
                        </a>
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        onClick={() => void handleConfirmGenerate()}
                        disabled={isGenerating || sourceUnavailable}
                        className="h-12 w-full min-w-44 bg-[#6741ca] text-white hover:bg-[#5733b9] sm:w-auto"
                      >
                        {isGenerating ? 'Generowanie CV...' : 'Generuj'}
                        {!isGenerating && (
                          <Image
                            src={ai_magic}
                            width={24}
                            height={24}
                            alt="ai_magic"
                            className="invert"
                            aria-hidden="true"
                          />
                        )}
                      </Button>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <DialogHeader className="flex w-full items-center gap-3 text-center sm:text-center">
                    <div className="mb-2 flex size-14 items-center justify-center rounded-full bg-amber-400/10 text-amber-300">
                      <AlertTriangle aria-hidden="true" className="size-7" />
                    </div>
                    <DialogTitle
                      ref={limitTitleRef}
                      tabIndex={-1}
                      className="text-[26px] leading-tight font-normal text-white focus:outline-none"
                    >
                      Osiągnąłeś limit CV dla swojego planu
                    </DialogTitle>
                    <DialogDescription className="max-w-xl text-[15px] leading-relaxed font-light text-white/70">
                      Limit zmienił się podczas generowania. Sprawdź listę CV albo zwiększ limit
                      swojego planu.
                    </DialogDescription>
                  </DialogHeader>

                  <div className="mt-8 flex flex-col-reverse justify-center gap-3 sm:flex-row sm:gap-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => handleCreateCvDialogChange(false)}
                      className="h-12 w-full min-w-40 border-white/30 bg-transparent text-white hover:bg-white/5 hover:text-white sm:w-auto"
                    >
                      Wróć do dashboardu
                    </Button>
                    <Button
                      type="button"
                      onClick={handleUpgradeTokens}
                      className="h-12 w-full min-w-44 bg-[#6741ca] text-white hover:bg-[#5733b9] sm:w-auto"
                    >
                      Zwiększ limit CV
                      <ArrowRight aria-hidden="true" />
                    </Button>
                  </div>
                </>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ResumeDashboard;
