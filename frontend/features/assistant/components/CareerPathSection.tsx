'use client';

import {
  ArrowDown,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  ExternalLink,
  MapPin,
  Sparkles,
} from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { createCvForOfferPath } from '@/features/auth/tool-destination';
import ReusableCard from '@/features/market-analysis/components/AssistantCards';
import SwotAnalysis from '@/features/market-analysis/components/SwotAnalysis';
import { CareerPathMatchResult, ConfidenceLevel, ScoredJobOffer } from '@/lib/types/jobOffers';
import { CareerPath } from '@/lib/types/recommendation';

import {
  formatLocations,
  formatSalary,
  getCategoryLabel,
  getOfferSourceLabel,
} from '../utils/jobOfferDisplay';
import CollapsibleButton from './CollapsibleButton';
import HorizontalCarousel from './HorizontalCarousel';

interface CareerPathSectionProps {
  path: CareerPath;
  index: number;
  matchResult?: CareerPathMatchResult;
  offersLoading?: boolean;
  offersError?: string | null;
}

export default function CareerPathSection({
  path,
  index,
  matchResult,
  offersLoading = false,
  offersError,
}: CareerPathSectionProps) {
  const [isCollapsed, setIsCollapsed] = useState(true);

  const cards = [
    {
      title: 'Wymagane umiejętności',
      items: path.requiredSkills,
      imageSrc: '/images/card-assistant-1.avif',
      badgeText: 'Wymagane umiejętności',
    },
    {
      title: 'Zalecane kursy',
      items: path.recommendedCourses,
      imageSrc: '/images/card-assistant-2.avif',
      badgeText: 'Zalecane kursy',
    },
    {
      title: 'Analiza rynku',
      items: path.marketAnalysis,
      imageSrc: '/images/card-assistant-3.avif',
      badgeText: 'Analiza rynku',
    },
  ];

  const formatDate = (value?: string) => {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleDateString('pl-PL', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  /** Wersja skrócona — używana, gdy karta jest wąska (rozwinięty sidepanel / mobile). */
  const formatDateShort = (value?: string) => {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleDateString('pl-PL', {
      day: '2-digit',
      month: '2-digit',
      year: '2-digit',
    });
  };

  const confidenceMeta: Record<
    ConfidenceLevel,
    {
      label: string;
      shortLabel: string;
      className: string;
      ArrowIcon: typeof ArrowUpRight;
      arrowClassName: string;
    }
  > = {
    high: {
      label: 'Wysoka pewność',
      shortLabel: 'Wysoka pewność',
      className: 'bg-primary text-primary-foreground hover:bg-primary',
      ArrowIcon: ArrowUpRight,
      arrowClassName: 'text-emerald-500',
    },
    medium: {
      label: 'Średnia pewność',
      shortLabel: 'Średnia pewność',
      className: 'bg-primary text-primary-foreground hover:bg-primary',
      ArrowIcon: ArrowRight,
      arrowClassName: 'text-amber-500',
    },
    low: {
      label: 'Niska pewność',
      shortLabel: 'Niska pewność',
      className: 'bg-primary text-primary-foreground hover:bg-primary',
      ArrowIcon: ArrowDownRight,
      arrowClassName: 'text-orange-500',
    },
    very_low: {
      label: 'Bardzo niska pewność',
      shortLabel: 'B. niska pewność',
      className: 'bg-primary text-primary-foreground hover:bg-primary',
      ArrowIcon: ArrowDown,
      arrowClassName: 'text-rose-500',
    },
  };

  const renderSkillBadge = (label: string, items: string[], tone: string) => {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <Badge
            variant="outline"
            tabIndex={0}
            className={`border-border px-2 py-1 text-xs whitespace-nowrap ${tone}`}
          >
            {label} {items.length}
          </Badge>
        </TooltipTrigger>
        <TooltipContent className="max-w-xs">
          <div className="space-y-1 text-xs">
            {items.length === 0 ? (
              <span>Brak</span>
            ) : (
              items.slice(0, 8).map((item, idx) => <div key={`${label}-${idx}`}>{item}</div>)
            )}
            {items.length > 8 && <div>+{items.length - 8} więcej</div>}
          </div>
        </TooltipContent>
      </Tooltip>
    );
  };

  // Etykiety w prawym rogu karty mają ten sam styl co nazwa firmy po lewej, żeby górne linie się zgrywały
  const offerMetaLabelClassName =
    'text-[10px] font-bold tracking-wider text-muted-foreground uppercase';
  const offerMetaValueClassName =
    'mt-0.5 text-[11px] font-semibold whitespace-nowrap text-foreground @min-[32rem]/offer:text-xs';

  const renderOfferCard = (offer: ScoredJobOffer) => {
    const locationLabel = formatLocations(offer.locations);
    const sourceLabel = getOfferSourceLabel(offer.source);
    const hasSalary = offer.salaryMin != null || offer.salaryMax != null;
    const confidence = confidenceMeta[offer.confidenceLevel] ?? confidenceMeta.medium;

    return (
      <div
        key={offer.id}
        className="font-grotesk @container/offer relative flex w-full flex-col rounded-[18px] border p-1 backdrop-blur-xl transition-all hover:shadow-2xl"
      >
        <div className="relative z-10 flex flex-1 flex-col overflow-hidden rounded-[14px] border bg-white/2 p-5 backdrop-blur-xl">
          <div className="relative mb-3 flex min-h-[56px] items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <p className="text-muted-foreground mb-0.5 text-[10px] font-bold tracking-wider uppercase">
                {offer.companyName}
              </p>
              <h5 className="text-foreground line-clamp-2 text-base leading-tight font-bold sm:text-lg">
                {offer.title}
              </h5>
              <p
                className={`mt-1.5 text-sm font-bold ${
                  hasSalary
                    ? 'text-action-link dark:text-violet-300'
                    : 'text-muted-foreground font-semibold'
                }`}
              >
                {formatSalary(offer)}
              </p>
            </div>
            <dl className="shrink-0 space-y-2 text-right">
              <div>
                <dt className={offerMetaLabelClassName}>Opublikowano</dt>
                <dd className={offerMetaValueClassName}>
                  <span className="@min-[32rem]/offer:hidden">
                    {formatDateShort(offer.publishedAt) || '—'}
                  </span>
                  <span className="hidden @min-[32rem]/offer:inline">
                    {formatDate(offer.publishedAt) || '—'}
                  </span>
                </dd>
              </div>
              {sourceLabel && (
                <div>
                  <dt className={offerMetaLabelClassName}>Źródło</dt>
                  <dd className={offerMetaValueClassName}>{sourceLabel}</dd>
                </div>
              )}
            </dl>
          </div>

          <div className="text-foreground/80 relative mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
            <span className="flex items-center gap-1">
              <MapPin className="h-3 w-3" /> {locationLabel || '—'}
            </span>
            <span className="flex items-center gap-1">
              <Briefcase className="h-3 w-3" /> {getCategoryLabel(offer.category)}
            </span>
          </div>

          <div className="relative mb-6">
            <p className="text-muted-foreground line-clamp-3 text-[12px] leading-relaxed">
              {offer.descriptionPreview || 'Szczegóły oferty dostępne po przejściu do ogłoszenia.'}
            </p>
          </div>

          <div className="relative mt-auto space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="bg-primary text-primary-foreground rounded-full border-none px-2 py-0.5 text-xs">
                Dopasowanie {offer.matchScore}%
              </Badge>
              <Badge
                variant="secondary"
                className="bg-primary hover:bg-primary text-primary-foreground rounded-full border-none px-2 py-0.5 text-xs"
              >
                {confidence.shortLabel}
              </Badge>
            </div>

            <div className="h-[4px] w-full rounded-full bg-white/10">
              <div
                className="bg-primary/[0.8] h-full rounded-full"
                style={{ width: `${offer.matchScore}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {renderSkillBadge(
                'Pasujące',
                offer.matchDetails?.userMatchedSkills ?? [],
                'text-foreground'
              )}
              {renderSkillBadge(
                'Braki',
                offer.matchDetails?.missingSkills ?? [],
                'text-foreground'
              )}
            </div>
          </div>
        </div>

        <div className="relative z-10 flex shrink-0 flex-wrap items-center justify-between gap-2 p-3">
          <Link
            href={createCvForOfferPath(offer.id)}
            prefetch={false}
            aria-label={`Stwórz CV pod ofertę ${offer.title} w ${offer.companyName}`}
            className="bg-action-primary hover:bg-action-primary-hover inline-flex min-h-11 flex-1 items-center justify-center rounded-lg px-3 text-center text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            Stwórz CV
          </Link>

          {offer.url && (
            <a
              target="_blank"
              rel="noopener noreferrer"
              href={offer.url}
              className="hover:bg-muted inline-flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              Zobacz ofertę
              <span className="sr-only"> (otwiera się w nowej karcie)</span>
              <ExternalLink aria-hidden className="h-3.5 w-3.5 shrink-0" />
            </a>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="bg-card text-card-foreground w-full min-w-0 rounded-2xl border shadow-sm">
      <div className="min-w-0 p-5 sm:p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-grotesk text-xl font-semibold wrap-anywhere">{path.careerName}</h3>
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline" className="min-h-11">
              <Link
                href={{
                  pathname: '/dashboard/roadmap',
                  // No career name here: the address reaches GA4 and the ad pixels,
                  // so the roadmap page looks the name up by its ID
                  query: {
                    source: 'assistant',
                    careerPathId: path.id,
                    pathIndex: String(index),
                  },
                }}
                className="font-poppins"
                aria-label={`Roadmapa dla ścieżki ${path.careerName}`}
              >
                <span>Roadmapa</span>
              </Link>
            </Button>
            <CollapsibleButton
              label={path.careerName}
              isCollapsed={isCollapsed}
              toggleCollapse={() => setIsCollapsed((current) => !current)}
            />
          </div>
        </div>

        <p className="font-grotesk text-muted-foreground break-words">{path.description}</p>

        <div hidden={isCollapsed}>
          <div className="space-y-5">
            <p className="ibm-plex-mono-regular mt-2">
              <strong>Dopasowanie profilu według AI</strong> {path.probability}%
            </p>

            <HorizontalCarousel
              label={`Informacje o ścieżce — ${path.careerName}`}
              desktopCardsPerView={2.33}
            >
              {cards.map((card, idx) => (
                <div
                  key={idx}
                  className="min-w-[calc(100%/var(--cards))] shrink-0 snap-start lg:min-w-[calc(87%/var(--cards-lg))]"
                >
                  <div className="h-full">
                    <ReusableCard data={card} />
                  </div>
                </div>
              ))}
            </HorizontalCarousel>

            <div className="mt-4">
              <h4 className="mb-3 font-bold">Analiza SWOT:</h4>
              <SwotAnalysis data={path.swot} className="ibm-plex-mono-regular" />
            </div>

            <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
              <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                <div className="space-y-1">
                  <h4 className="font-grotesk text-lg font-semibold">Dopasowane oferty pracy</h4>
                  <p className="text-muted-foreground text-sm">
                    Przy dopasowaniu uwzględniamy m.in. umiejętności, branżę i poziom doświadczenia.
                  </p>
                </div>
                {!offersLoading &&
                  !offersError &&
                  matchResult &&
                  matchResult.matchedOffers.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <Badge
                        variant="secondary"
                        className="text-foreground bg-white/5 px-2 py-0.5 whitespace-nowrap"
                      >
                        Średnio {Math.round(matchResult.averageMatchScore)}%
                      </Badge>
                      <Badge
                        variant="outline"
                        className="text-foreground border-white/10 px-2 py-0.5 whitespace-nowrap"
                      >
                        Wysokie dopasowanie · {matchResult.highQualityMatches}
                      </Badge>
                      <Badge
                        variant="outline"
                        className="text-foreground border-white/10 px-2 py-0.5 whitespace-nowrap"
                      >
                        {matchResult.totalOffersInCategory} w kategorii
                      </Badge>
                    </div>
                  )}
              </div>

              {offersError && (
                <div className="mt-3 text-sm text-rose-800 dark:text-rose-200">{offersError}</div>
              )}

              {!offersError && matchResult?.dataQualityWarning && (
                <div className="font-grotesk mt-3 inline-flex items-center gap-2 text-xs text-amber-800 dark:text-amber-200">
                  <Sparkles className="h-3 w-3" />
                  Za mało ofert, aby wyświetlić dodatkowe statystyki.
                </div>
              )}

              {offersLoading && (
                <div className="mt-4 grid gap-3 md:grid-cols-2">
                  {[0, 1].map((idx) => (
                    <Card key={`skeleton-${idx}`} className="border-white/10 bg-white/[0.03]">
                      <CardHeader className="space-y-3 pb-3">
                        <Skeleton className="h-4 w-2/3" />
                        <Skeleton className="h-3 w-1/2" />
                        <Skeleton className="h-2 w-full" />
                      </CardHeader>
                      <CardContent className="space-y-2">
                        <Skeleton className="h-3 w-full" />
                        <Skeleton className="h-3 w-4/5" />
                        <Skeleton className="h-8 w-28" />
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}

              {!offersLoading &&
                !offersError &&
                (matchResult?.matchedOffers?.length ?? 0) === 0 && (
                  <div className="font-grotesk text-muted-foreground mt-4 text-sm">
                    Brak dopasowanych ofert dla tej ścieżki.
                  </div>
                )}

              {!offersLoading && !offersError && (matchResult?.matchedOffers?.length ?? 0) > 0 && (
                <div className="mt-4 grid gap-3 md:grid-cols-2">
                  {matchResult?.matchedOffers.map(renderOfferCard)}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
