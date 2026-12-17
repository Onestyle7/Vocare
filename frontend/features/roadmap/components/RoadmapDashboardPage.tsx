'use client';

import { ArrowRight, Clock, Layers3, Map, Plus, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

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
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import ServiceCostConfirmationDialog from '@/features/billing/components/ServiceCostConfirmationDialog';
import { useTokenBalanceContext } from '@/features/billing/components/SubscriptionTokenProvider';
import { ROADMAP_GENERATION_PRICE } from '@/features/billing/constants';
import { GridBackgroundDemo } from '@/features/market-analysis/components/GridBackgroundDemo';
import type { CareerPath } from '@/lib/types/recommendation';
import type { GenerateRoadmapPayload, RoadmapListItemDto } from '@/lib/types/roadmap';
import { cn } from '@/lib/utils';

import { useRoadmapDashboardActions } from '../hooks/useRoadmapDashboardActions';

const timeHorizonOptions = [3, 6, 9, 12, 18, 24] as const;
const DEFAULT_ROADMAP_LIMIT = 1;
const PREMIUM_ROADMAP_LIMIT = 10;
const ROADMAPS_SECTION_ID = 'active-roadmaps-section';
const DIALOG_HANDOFF_DELAY_MS = 220;

type CareerPathOption = Pick<CareerPath, 'id' | 'careerName' | 'description'>;

const formatDate = (value: string) =>
  new Date(value).toLocaleString('pl-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour12: false,
  });

// removed normalizeErrorMessage

const formatRoadmapLimitNoun = (count: number) => {
  if (count === 1) return 'roadmapę';
  if (count >= 2 && count <= 4) return 'roadmapy';
  return 'roadmap';
};

const formatRoadmapStatusLabel = (
  status: RoadmapListItemDto['status'],
  generationStatus?: string
) => {
  if (generationStatus === 'Failed') return 'Błąd generacji';

  switch (status) {
    case 'Generating':
      return 'Generowanie...';
    case 'Draft':
      return 'Szkic';
    case 'Completed':
      return 'Ukończona';
    case 'Archived':
      return 'Archiwum';
    default:
      return 'Aktywna';
  }
};

interface RoadmapDashboardPageProps {
  initialRoadmaps: RoadmapListItemDto[];
  initialError: string | null;
  availableCareerPaths: CareerPathOption[];
  careerPathsFailed?: boolean;
}

export default function RoadmapDashboardPage({
  initialRoadmaps,
  initialError,
  availableCareerPaths,
  careerPathsFailed = false,
}: RoadmapDashboardPageProps) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { hasActiveSubscription } = useTokenBalanceContext();
  const { handleGenerateRoadmap, handleArchiveRoadmap, isPending, deletingId } =
    useRoadmapDashboardActions();

  const [timeHorizonMonths, setTimeHorizonMonths] = useState<number>(9);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isCostDialogOpen, setIsCostDialogOpen] = useState(false);
  const [pendingCreatePayload, setPendingCreatePayload] = useState<GenerateRoadmapPayload | null>(
    null
  );
  const [selectedCareerPathId, setSelectedCareerPathId] = useState('');
  const selectedCareerPathName =
    availableCareerPaths.find((path) => path.id === selectedCareerPathId)?.careerName ?? '';
  const canChoosePath = !careerPathsFailed && availableCareerPaths.length > 0 && !initialError;
  const [deleteDialogRoadmapId, setDeleteDialogRoadmapId] = useState<string | null>(null);
  const dialogHandoffTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const roadmaps = initialRoadmaps;
  const roadmapsError = initialError;
  const isCreatingRoadmap = isPending;
  const deletingRoadmapId = deletingId;
  const roadmapLimit = hasActiveSubscription ? PREMIUM_ROADMAP_LIMIT : DEFAULT_ROADMAP_LIMIT;

  const intentCareerPathId = searchParams.get('careerPathId') ?? '';
  // Looked up rather than passed in the address, which GA4 and the ad pixels receive.
  // A string, so the effect below doesn't re-run on every refresh of the server props.
  const intentCareerPathName = useMemo(
    () => availableCareerPaths.find((path) => path.id === intentCareerPathId)?.careerName ?? '',
    [availableCareerPaths, intentCareerPathId]
  );

  const createPayload = useMemo<GenerateRoadmapPayload>(
    () => ({
      careerPathId: selectedCareerPathId,
      timeHorizonMonths,
    }),
    [selectedCareerPathId, timeHorizonMonths]
  );

  const visibleRoadmaps = useMemo(
    () => roadmaps.filter((roadmap) => roadmap.status !== 'Archived'),
    [roadmaps]
  );
  const activeRoadmapsForLimits = useMemo(
    () => visibleRoadmaps.filter((roadmap) => roadmap.generationStatus !== 'Failed'),
    [visibleRoadmaps]
  );
  const currentRoadmapCount = activeRoadmapsForLimits.length;
  const isRoadmapLimitReached = currentRoadmapCount >= roadmapLimit;

  const selectedPathExistingRoadmap = useMemo(() => {
    const normalizedCareerPathName = selectedCareerPathName.trim().toLowerCase();
    if (!normalizedCareerPathName) {
      return null;
    }

    return (
      activeRoadmapsForLimits.find(
        (roadmap) => roadmap.careerPathName.trim().toLowerCase() === normalizedCareerPathName
      ) ?? null
    );
  }, [activeRoadmapsForLimits, selectedCareerPathName]);

  const canCreateRoadmap =
    canChoosePath &&
    selectedCareerPathName.length > 0 &&
    !isCreatingRoadmap &&
    !selectedPathExistingRoadmap &&
    !isRoadmapLimitReached;

  const roadmapUsageLabel = useMemo(() => {
    return `${currentRoadmapCount}/${roadmapLimit}`;
  }, [currentRoadmapCount, roadmapLimit]);

  const roadmapLimitDescription = useMemo(() => {
    return `Możesz mieć maksymalnie ${roadmapLimit} ${formatRoadmapLimitNoun(roadmapLimit)} w swoim aktualnym planie.`;
  }, [roadmapLimit]);

  const roadmapLimitHoverMessage = useMemo(() => {
    return `Osiągnięto limit roadmap dla obecnego planu (${currentRoadmapCount}/${roadmapLimit}). Usuń roadmapę albo przejdź na Pro.`;
  }, [currentRoadmapCount, roadmapLimit]);

  const showRoadmapLimitReachedToast = useCallback(() => {
    toast.error('Osiągnięto limit roadmap dla obecnego planu.', {
      action: {
        label: 'Ulepsz',
        onClick: () => router.push('/pricing'),
      },
      cancel: {
        label: 'Usuń roadmapę',
        onClick: () =>
          document
            .getElementById(ROADMAPS_SECTION_ID)
            ?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
      },
    });
  }, [router]);

  const clearDialogHandoffTimeout = useCallback(() => {
    if (!dialogHandoffTimeoutRef.current) return;
    clearTimeout(dialogHandoffTimeoutRef.current);
    dialogHandoffTimeoutRef.current = null;
  }, []);

  const scheduleDialogHandoff = useCallback(
    (callback: () => void) => {
      clearDialogHandoffTimeout();
      dialogHandoffTimeoutRef.current = setTimeout(() => {
        dialogHandoffTimeoutRef.current = null;
        callback();
      }, DIALOG_HANDOFF_DELAY_MS);
    },
    [clearDialogHandoffTimeout]
  );

  useEffect(() => () => clearDialogHandoffTimeout(), [clearDialogHandoffTimeout]);

  const handleManageRoadmaps = useCallback(() => {
    document
      .getElementById(ROADMAPS_SECTION_ID)
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const handleOpenCreateDialog = useCallback(() => {
    if (isRoadmapLimitReached) {
      showRoadmapLimitReachedToast();
      return;
    }

    clearDialogHandoffTimeout();
    setPendingCreatePayload(null);
    setIsCostDialogOpen(false);
    setIsCreateDialogOpen(true);
  }, [clearDialogHandoffTimeout, isRoadmapLimitReached, showRoadmapLimitReachedToast]);

  useEffect(() => {
    if (!intentCareerPathId || !canChoosePath) return;
    if (!intentCareerPathName) {
      router.replace(pathname, { scroll: false });
      toast.info('Ten kierunek nie jest już dostępny. Wybierz inny z aktualnej listy.');
      return;
    }
    setSelectedCareerPathId(intentCareerPathId);

    if (isRoadmapLimitReached) {
      showRoadmapLimitReachedToast();
    } else {
      clearDialogHandoffTimeout();
      setPendingCreatePayload(null);
      setIsCostDialogOpen(false);
      setIsCreateDialogOpen(true);
    }

    router.replace(pathname, { scroll: false });
  }, [
    intentCareerPathId,
    intentCareerPathName,
    canChoosePath,
    isRoadmapLimitReached,
    pathname,
    router,
    clearDialogHandoffTimeout,
    showRoadmapLimitReachedToast,
  ]);

  const isAnyRoadmapGenerating = useMemo(() => {
    return visibleRoadmaps.some(
      (r) => r.generationStatus === 'Generating' || r.generationStatus === 'Pending'
    );
  }, [visibleRoadmaps]);

  useEffect(() => {
    // TODO: Po wejściu na stronę i tak musimy odczekać 4 sekundy przed odświeżeniem
    // TODO: Zobaczyć czy insufficient tokens są obsłużone wszędzie
    // TODO: Zobaczyć jakie kody błędów mają insufficient tokens -> INSUFFICIENT_TOKENS
    if (isAnyRoadmapGenerating) {
      const interval = setInterval(async () => {
        router.refresh();
      }, 3000);
      return () => clearInterval(interval);
    }
  }, [isAnyRoadmapGenerating, router]);

  const handleRequestCreateRoadmap = () => {
    if (isRoadmapLimitReached) {
      showRoadmapLimitReachedToast();
      return;
    }

    if (!canCreateRoadmap) return;

    setPendingCreatePayload(createPayload);
    setIsCreateDialogOpen(false);
    scheduleDialogHandoff(() => setIsCostDialogOpen(true));
  };

  const handleBackToCreateRoadmap = () => {
    setIsCostDialogOpen(false);
    scheduleDialogHandoff(() => setIsCreateDialogOpen(true));
  };

  const handleCostDialogOpenChange = (open: boolean) => {
    setIsCostDialogOpen(open);

    if (!open) {
      clearDialogHandoffTimeout();
      setPendingCreatePayload(null);
    }
  };

  const handleConfirmCreateRoadmap = async () => {
    if (!pendingCreatePayload) return 'error' as const;

    if (isRoadmapLimitReached) {
      showRoadmapLimitReachedToast();
      return 'handled-error' as const;
    }

    if (selectedPathExistingRoadmap) {
      toast.error('Masz już roadmapę dla tej ścieżki.', {
        description: 'Otwórz istniejącą roadmapę zamiast tworzyć duplikat.',
      });
      return 'handled-error' as const;
    }

    return handleGenerateRoadmap(pendingCreatePayload);
  };

  const handleDeleteRoadmap = (roadmapId: string) => {
    handleArchiveRoadmap(roadmapId, () => {
      setDeleteDialogRoadmapId(null);
    });
  };

  return (
    <div className="min-h-screen">
      <div className="font-grotesk relative">
        <GridBackgroundDemo />

        <div className="relative z-10 w-full">
          <div className="container mx-auto">
            <div className="flex flex-col gap-8 md:gap-10">
              <CreateRoadmapDialog
                open={canChoosePath && isCreateDialogOpen}
                onOpenChange={setIsCreateDialogOpen}
                careerPathOptions={availableCareerPaths}
                selectedCareerPathId={selectedCareerPathId}
                onCareerPathChange={setSelectedCareerPathId}
                timeHorizonMonths={timeHorizonMonths}
                onTimeHorizonChange={setTimeHorizonMonths}
                onCreate={handleRequestCreateRoadmap}
                isCreatingRoadmap={isCreatingRoadmap}
                existingRoadmap={selectedPathExistingRoadmap}
                isRoadmapLimitReached={isRoadmapLimitReached}
                roadmapLimitReachedDescription={roadmapLimitHoverMessage}
                onManageRoadmaps={handleManageRoadmaps}
              />

              <ServiceCostConfirmationDialog
                open={canChoosePath && isCostDialogOpen && Boolean(selectedCareerPathName)}
                onOpenChange={handleCostDialogOpenChange}
                icon={Map}
                title="Wygenerować roadmapę?"
                tokenCost={ROADMAP_GENERATION_PRICE}
                pendingLabel="Uruchamianie generowania..."
                statusLabel="Trwa uruchamianie generowania roadmapy."
                errorBackLabel="Wróć do roadmap"
                freeDescription="Generowanie roadmapy jest obecnie bezpłatne i nie wykorzysta żadnych tokenów."
                additionalDescription={
                  pendingCreatePayload
                    ? `Ścieżka: ${selectedCareerPathName || 'wybrana ścieżka kariery'}, horyzont: ${pendingCreatePayload.timeHorizonMonths} mies.`
                    : undefined
                }
                errorMessage="Nie udało się potwierdzić wyniku operacji. Przed ponowną próbą sprawdź listę roadmap — nowe generowanie mogło już zostać uruchomione."
                onBack={handleBackToCreateRoadmap}
                onConfirm={handleConfirmCreateRoadmap}
              />

              <div className="flex flex-col items-start gap-4">
                <div className="flex flex-wrap items-center gap-3 md:gap-4">
                  <Badge variant="secondary" className="font-poppins">
                    {roadmapUsageLabel}
                  </Badge>

                  {canChoosePath && visibleRoadmaps.length > 0 && (
                    <CreateRoadmapButton
                      onClick={handleOpenCreateDialog}
                      disabled={isRoadmapLimitReached}
                      tooltipContent={roadmapLimitHoverMessage}
                      className="font-poppins gap-2"
                    />
                  )}
                </div>

                <div className="flex flex-col gap-2">
                  <h1 className="font-regular max-w-xl text-left text-3xl tracking-tighter md:text-5xl">
                    Twoje roadmapy
                  </h1>
                  <p className="text-muted-foreground max-w-xl text-left text-lg leading-relaxed tracking-tight lg:max-w-lg">
                    {roadmapLimitDescription}
                  </p>
                </div>
              </div>

              <div
                id={ROADMAPS_SECTION_ID}
                className="grid grid-cols-1 gap-6 md:grid-cols-2 md:gap-8 lg:grid-cols-3"
              >
                {!roadmapsError && !canChoosePath && (
                  <div className="col-span-full flex min-h-64 flex-col items-center justify-center gap-3 rounded-xl border border-dashed p-6 text-center">
                    <Map className="text-muted-foreground size-9" aria-hidden="true" />
                    {careerPathsFailed ? (
                      <>
                        <h3 role="alert" className="text-lg font-medium">
                          Nie udało się pobrać kierunków kariery
                        </h3>
                        <p className="text-muted-foreground max-w-md text-sm">
                          Spróbuj ponownie, żeby wybrać kierunek do nowego planu.
                        </p>
                        <Button type="button" onClick={() => router.refresh()}>
                          Spróbuj ponownie
                        </Button>
                      </>
                    ) : (
                      <>
                        <h3 className="text-lg font-medium">Najpierw wybierz kierunek kariery</h3>
                        <p className="text-muted-foreground max-w-md text-sm leading-relaxed">
                          W asystencie sprawdź rekomendacje i wybierz „Roadmapa” przy interesującym
                          Cię kierunku. Wrócisz tu, aby ustalić czas nauki.
                        </p>
                        <Button asChild>
                          <Link href="/dashboard/assistant">
                            Przejdź do asystenta <ArrowRight aria-hidden="true" />
                          </Link>
                        </Button>
                      </>
                    )}
                  </div>
                )}
                {roadmapsError ? (
                  <div className="col-span-full rounded-xl border border-rose-200 bg-rose-50 p-6">
                    <p className="text-sm text-rose-800">{roadmapsError}</p>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => router.refresh()}
                      className="font-poppins mt-4 bg-white text-slate-950"
                    >
                      Odśwież
                    </Button>
                  </div>
                ) : visibleRoadmaps.length === 0 ? (
                  canChoosePath && (
                    <EmptyState
                      onCreate={handleOpenCreateDialog}
                      isCreateDisabled={isRoadmapLimitReached}
                      createTooltipContent={roadmapLimitHoverMessage}
                    />
                  )
                ) : (
                  <>
                    {visibleRoadmaps.map((roadmap) => {
                      const isFailed = roadmap.generationStatus === 'Failed';
                      const isGeneratingOrPending =
                        roadmap.generationStatus === 'Generating' ||
                        roadmap.generationStatus === 'Pending';
                      const isBlocked = isFailed || isGeneratingOrPending;

                      const failureReasonText =
                        roadmap.failureReason && roadmap.failureReason.trim().length > 0
                          ? roadmap.failureReason
                          : 'Generowanie nie powiodło się - usuń roadmapę i spróbuj ponownie';

                      return (
                        <article key={roadmap.id} className="relative min-w-0">
                          <div
                            className={cn(
                              'group bg-background flex h-[400px] min-w-0 flex-col gap-2 overflow-hidden rounded-xl border p-3 transition-shadow md:p-4',
                              !isBlocked && 'hover:shadow-lg',
                              isFailed &&
                                'border-rose-300 bg-rose-50/20 dark:border-rose-900/50 dark:bg-rose-950/20',
                              isGeneratingOrPending && 'opacity-60'
                            )}
                          >
                            <div className="flex h-full min-w-0 flex-col rounded-md border">
                              <div className="bg-muted group relative mb-2 h-1/2 rounded-tl-md rounded-tr-md">
                                <div className="absolute top-0 right-0 p-2">
                                  <div className="flex flex-col items-end gap-2">
                                    {!isFailed && (
                                      <Badge className="font-poppins rounded-[7px] border border-white/60 bg-white/90 px-2.5 py-1 text-slate-800 shadow-none backdrop-blur-sm hover:bg-white">
                                        {roadmap.timeHorizonMonths} mies.
                                      </Badge>
                                    )}
                                    <Badge
                                      variant={isFailed ? 'destructive' : 'secondary'}
                                      className={cn(
                                        'font-poppins rounded-[7px] px-2.5 py-1 shadow-none backdrop-blur-sm',
                                        isFailed
                                          ? 'border border-rose-600 bg-rose-500 text-white hover:bg-rose-600'
                                          : 'border border-white/60 bg-white/85 text-slate-700 hover:bg-white'
                                      )}
                                    >
                                      {formatRoadmapStatusLabel(
                                        roadmap.status,
                                        roadmap.generationStatus
                                      )}
                                    </Badge>
                                  </div>
                                </div>

                                <div className="absolute top-0 left-0 z-20 p-2">
                                  <AlertDialog
                                    open={deleteDialogRoadmapId === roadmap.id}
                                    onOpenChange={(open) =>
                                      setDeleteDialogRoadmapId(open ? roadmap.id : null)
                                    }
                                  >
                                    <AlertDialogTrigger asChild>
                                      <button
                                        type="button"
                                        onClick={(event) => {
                                          event.preventDefault();
                                          event.stopPropagation();
                                          setDeleteDialogRoadmapId(roadmap.id);
                                        }}
                                        aria-label={`Usuń plan ${roadmap.title || roadmap.careerPathName}`}
                                        disabled={deletingRoadmapId === roadmap.id}
                                        className={cn(
                                          'flex size-11 cursor-pointer items-center justify-center rounded-lg border p-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 disabled:cursor-not-allowed',
                                          isFailed
                                            ? 'border-rose-700 bg-rose-700 text-white hover:bg-rose-800'
                                            : 'border-slate-300 bg-white text-slate-700 hover:bg-rose-50 hover:text-rose-800 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-rose-950'
                                        )}
                                      >
                                        <Trash2
                                          size={16}
                                          className="transition-all hover:scale-110"
                                        />
                                      </button>
                                    </AlertDialogTrigger>

                                    <AlertDialogContent className="font-grotesk border-white/10 bg-[#0b1016] text-white shadow-[0_24px_80px_-32px_rgba(0,0,0,0.65)]">
                                      <AlertDialogHeader>
                                        <AlertDialogTitle className="text-white">
                                          Usunąć plan kariery?
                                        </AlertDialogTitle>
                                        <AlertDialogDescription className="text-white/60">
                                          Usuniesz plan „{roadmap.title || roadmap.careerPathName}”.
                                          Tej operacji nie można cofnąć.
                                        </AlertDialogDescription>
                                      </AlertDialogHeader>
                                      <AlertDialogFooter>
                                        <AlertDialogCancel
                                          onClick={(event) => {
                                            event.preventDefault();
                                            event.stopPropagation();
                                            setDeleteDialogRoadmapId(null);
                                          }}
                                          className="border-white/10 bg-white/[0.03] text-white/75 hover:bg-white/[0.06] hover:text-white"
                                        >
                                          Zachowaj roadmapę
                                        </AlertDialogCancel>
                                        <AlertDialogAction
                                          className="bg-red-500 text-white hover:bg-red-400"
                                          onClick={(event) => {
                                            event.stopPropagation();
                                            void handleDeleteRoadmap(roadmap.id);
                                          }}
                                        >
                                          Tak, chcę usunąć
                                        </AlertDialogAction>
                                      </AlertDialogFooter>
                                    </AlertDialogContent>
                                  </AlertDialog>
                                </div>

                                <div className="flex h-full min-w-0 flex-col items-center justify-center overflow-hidden px-4 md:px-5">
                                  <Layers3 className="text-muted-foreground/50 h-56 w-56 translate-y-[65%] transition-all group-hover:translate-y-[50%] md:h-72 md:w-72" />

                                  <div className="mt-5 w-full">
                                    <div
                                      className="absolute inset-x-4 bottom-3 h-2 rounded-full bg-zinc-300 dark:bg-zinc-600"
                                      role="progressbar"
                                      aria-label={`Postęp planu ${roadmap.title || roadmap.careerPathName}`}
                                      aria-valuenow={roadmap.progress}
                                      aria-valuemax={100}
                                    >
                                      <div
                                        className="bg-action-primary h-full rounded-full dark:bg-violet-300"
                                        style={{ width: `${roadmap.progress}%` }}
                                      />
                                    </div>
                                  </div>
                                </div>
                              </div>

                              <div className="min-w-0 flex-1 p-3 md:p-4">
                                <h3 className="line-clamp-1 text-base font-semibold break-words md:text-xl">
                                  {!isFailed && roadmap.title}
                                </h3>
                                <p className="text-muted-foreground mt-0.5 line-clamp-1 text-sm break-words">
                                  {roadmap.careerPathName}
                                </p>

                                {isFailed && (
                                  <div className="mt-2 rounded-lg border border-rose-200 bg-rose-50 p-2 dark:border-rose-900/60 dark:bg-rose-950/40">
                                    <p className="line-clamp-2 text-xs leading-relaxed font-medium text-rose-700 dark:text-rose-300">
                                      {failureReasonText}
                                    </p>
                                  </div>
                                )}
                              </div>

                              <Separator className="w-full" />

                              <div className="flex min-h-[72px] min-w-0 items-center justify-between gap-3 p-3 md:p-4">
                                {isBlocked ? (
                                  <span className="text-muted-foreground text-sm font-medium">
                                    {isFailed ? 'Błąd generowania' : 'Tworzenie planu…'}
                                  </span>
                                ) : (
                                  <Button asChild size="sm" className="shrink-0">
                                    <Link
                                      href={`/roadmap/${roadmap.id}`}
                                      aria-label={`Otwórz plan ${roadmap.title || roadmap.careerPathName}`}
                                      className="after:absolute after:inset-0 after:z-10 after:rounded-xl focus-visible:after:outline-2 focus-visible:after:outline-violet-600"
                                    >
                                      Otwórz
                                    </Link>
                                  </Button>
                                )}
                                <div className="text-muted-foreground flex min-w-0 items-center gap-2">
                                  <Clock className="h-4 w-4 shrink-0" />
                                  <p className="min-w-0 text-sm font-semibold break-words">
                                    Utworzono {formatDate(roadmap.createdAt)}
                                  </p>
                                </div>
                              </div>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function CreateRoadmapDialog({
  open,
  onOpenChange,
  careerPathOptions,
  selectedCareerPathId,
  onCareerPathChange,
  timeHorizonMonths,
  onTimeHorizonChange,
  onCreate,
  isCreatingRoadmap,
  existingRoadmap,
  isRoadmapLimitReached,
  roadmapLimitReachedDescription,
  onManageRoadmaps,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  careerPathOptions: CareerPathOption[];
  selectedCareerPathId: string;
  onCareerPathChange: (careerPathId: string) => void;
  timeHorizonMonths: number;
  onTimeHorizonChange: (months: number) => void;
  onCreate: () => void;
  isCreatingRoadmap: boolean;
  existingRoadmap: RoadmapListItemDto | null;
  isRoadmapLimitReached: boolean;
  roadmapLimitReachedDescription: string;
  onManageRoadmaps: () => void;
}) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const canSubmit =
    careerPathOptions.some((path) => path.id === selectedCareerPathId) &&
    !isCreatingRoadmap &&
    !existingRoadmap &&
    !isRoadmapLimitReached;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          titleRef.current?.focus();
        }}
        className="font-poppins max-h-[90dvh] max-w-xl overflow-y-auto rounded-[24px] border p-0 shadow-[0_24px_80px_-32px_rgba(15,23,42,0.25)]"
      >
        <DialogHeader className="px-6 pt-6">
          <DialogTitle
            ref={titleRef}
            tabIndex={-1}
            className="text-2xl font-semibold tracking-tight focus:outline-none"
          >
            Utwórz roadmapę
          </DialogTitle>
          <DialogDescription className="text-sm leading-relaxed">
            Wybierz ścieżkę kariery i horyzont czasowy.
          </DialogDescription>
        </DialogHeader>

        <Separator />
        <div className="flex flex-col gap-6 px-6 py-6">
          <div className="flex flex-col gap-2">
            <label htmlFor="plan-career-path" className="text-sm font-medium">
              Ścieżka kariery
            </label>
            <Select value={selectedCareerPathId} onValueChange={onCareerPathChange}>
              <SelectTrigger id="plan-career-path" className="w-full">
                <SelectValue placeholder="Wybierz ścieżkę kariery" />
              </SelectTrigger>
              <SelectContent>
                {careerPathOptions.map((careerPath) => (
                  <SelectItem key={careerPath.id} value={careerPath.id}>
                    {careerPath.careerName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-3">
            <p className="text-sm font-medium">Horyzont czasowy</p>
            <div className="flex flex-wrap gap-2">
              {timeHorizonOptions.map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={option === timeHorizonMonths}
                  onClick={() => onTimeHorizonChange(option)}
                  className={cn(
                    'font-poppins min-w-0 flex-1 basis-[calc(50%-0.25rem)] cursor-pointer rounded-[7px] border px-3 py-2 text-center text-sm transition-colors md:flex-none md:basis-auto',
                    option === timeHorizonMonths
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-background text-muted-foreground hover:text-foreground'
                  )}
                >
                  {option} mies.
                </button>
              ))}
            </div>
          </div>

          {isRoadmapLimitReached ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4">
              <p className="text-sm font-medium text-rose-800">
                Osiągnięto limit roadmap dla obecnego planu.
              </p>
              <p className="mt-1 text-sm leading-relaxed text-rose-700">
                {roadmapLimitReachedDescription}
              </p>
              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    onOpenChange(false);
                    onManageRoadmaps();
                  }}
                >
                  Usuń roadmapę
                </Button>
                <Button asChild>
                  <Link href="/pricing">Idź Pro</Link>
                </Button>
              </div>
            </div>
          ) : existingRoadmap ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
              <p className="text-sm font-medium text-amber-800">Masz już plan dla tej ścieżki.</p>
              <p className="mt-1 text-sm leading-relaxed text-amber-700">
                Możesz kontynuować naukę w zapisanym planie.
              </p>
              <div className="mt-4">
                <Button asChild className="w-full sm:w-auto">
                  <Link href={`/roadmap/${existingRoadmap.id}`}>Otwórz zapisany plan</Link>
                </Button>
              </div>
            </div>
          ) : null}
        </div>

        <DialogFooter className="border-t px-6 pt-5 pb-6 sm:justify-between">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Anuluj
          </Button>
          <Button type="button" onClick={() => void onCreate()} disabled={!canSubmit}>
            {isCreatingRoadmap ? 'Tworzenie...' : 'Utwórz roadmapę'}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function CreateRoadmapButton({
  onClick,
  disabled,
  tooltipContent,
  className,
  wrapperClassName,
}: {
  onClick: () => void;
  disabled: boolean;
  tooltipContent: string;
  className?: string;
  wrapperClassName?: string;
}) {
  const button = (
    <Button
      type="button"
      className={cn('gap-2', disabled && 'cursor-not-allowed', className)}
      onClick={onClick}
      disabled={disabled}
    >
      <Plus className="h-4 w-4" />
      Stwórz roadmapę
    </Button>
  );

  if (!disabled) {
    return button;
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className={cn('inline-flex', wrapperClassName)} tabIndex={0}>
          {button}
        </span>
      </TooltipTrigger>
      <TooltipContent side="bottom" sideOffset={8} className="font-poppins max-w-xs">
        {tooltipContent}
      </TooltipContent>
    </Tooltip>
  );
}

function EmptyState({
  onCreate,
  isCreateDisabled,
  createTooltipContent,
}: {
  onCreate: () => void;
  isCreateDisabled: boolean;
  createTooltipContent: string;
}) {
  return (
    <div className="col-span-full flex h-[400px] flex-col items-center justify-center rounded-xl border border-dashed p-6 text-center md:p-8">
      <Layers3 className="text-muted-foreground mb-4 h-12 w-12" />
      <h3 className="mb-2 text-lg font-medium">Brak aktywnych roadmap</h3>
      <p className="text-muted-foreground mb-4 max-w-sm text-center text-sm leading-relaxed">
        Nie masz jeszcze żadnej aktywnej roadmapy.
      </p>
      <CreateRoadmapButton
        onClick={onCreate}
        disabled={isCreateDisabled}
        tooltipContent={createTooltipContent}
        className="w-full md:w-auto"
        wrapperClassName="w-full md:w-auto"
      />
    </div>
  );
}
