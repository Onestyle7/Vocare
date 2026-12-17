'use client';

import { ArrowDown, ArrowRight, ArrowUp, Loader2 } from 'lucide-react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useId, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { toast } from 'sonner';

import {
  market_motywacja,
  market_rekomendacja,
  market_star_big,
  market_star_small,
  market_styl_pracy,
  market_wejscie,
  market_wynagrodzenie,
} from '@/features/marketing/constants';
import {
  IndustryStatisticsDto,
  MarketAnalysisDetailsDto,
  SalaryProgressionDto,
  SkillDemandDto,
  WorkAttributesDto,
} from '@/lib/types/marketAnalysis';
import { cn } from '@/lib/utils';

import { Button } from '../../../components/ui/button';
import { Separator } from '../../../components/ui/separator';
import { MarketAnalysisDomainError } from '../dal/services';
import { useMarketAnalysisActions } from '../hooks/useMarketAnalysisActions';
import {
  analysisDateLabel,
  type ChartTable,
  formatCurrency,
  getRadarData,
  isValidNumber,
  recommendations,
  salaryTable,
  workTable,
} from '../report';
import MarketAnalysisCostConfirmationDialog from './MarketAnalysisCostConfirmationDialog';
import NoMarketAnalysisState from './NoMarketAnalysisState';

const hasAnalysisPayload = (details?: MarketAnalysisDetailsDto | null) =>
  Boolean(
    details &&
    ((details.industryStatistics?.length ?? 0) > 0 ||
      (details.marketTrends?.length ?? 0) > 0 ||
      (details.skillDemand?.length ?? 0) > 0)
  );

function ChartData({ table, children }: { table: ChartTable; children: React.ReactNode }) {
  const values = (
    <table className="w-full table-fixed text-left text-sm wrap-anywhere">
      <caption className="text-foreground pb-3 text-left">{table.description}</caption>
      <thead>
        <tr>
          {table.columns.map((name) => (
            <th key={name} scope="col" className="pb-2">
              {name}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {table.rows.map(([label, value], i) => (
          <tr key={i} className="border-border border-t align-top">
            <th scope="row" className="py-2 pr-2 font-medium whitespace-pre-line">
              {label}
            </th>
            <td className="text-foreground py-2 whitespace-pre-line">{value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
  if (table.rows.length < 2) return values;
  return (
    <div className="@container mt-3">
      <div className="@min-[450px]:hidden">{values}</div>
      <div className="hidden @min-[450px]:block">
        <div aria-hidden="true">{children}</div>
        <details className="mt-2 scroll-mt-24 border-t text-sm">
          <summary className="text-foreground min-h-11 cursor-pointer scroll-mt-24 py-3 font-semibold underline underline-offset-4 focus-visible:outline-2">
            Pokaż dane w tabeli<span className="sr-only"> — {table.title}</span>
          </summary>
          {values}
        </details>
      </div>
    </div>
  );
}

const difficultyBand = (score?: number) => {
  if (!isValidNumber(score)) return 'bg-slate-200 text-slate-800';
  if ((score as number) >= 70) return 'bg-amber-100 text-amber-800';
  if ((score as number) >= 40) return 'bg-blue-100 text-blue-800';
  return 'bg-emerald-100 text-emerald-800';
};

const DifficultyGauge = ({ value }: { value?: number }) => {
  const id = useId();
  if (!isValidNumber(value)) return <p>Brak oceny trudności.</p>;
  const safeValue = Math.min(Math.max(value, 0), 100);
  return (
    <div className="relative flex h-40 w-40 items-center justify-center">
      <svg className="h-full w-full" viewBox="0 0 120 120">
        <defs>
          <linearGradient id={id} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#6366f1" />
          </linearGradient>
        </defs>
        <circle cx="60" cy="60" r="52" fill="var(--card)" stroke="var(--border)" strokeWidth="6" />
        <circle
          cx="60"
          cy="60"
          r="52"
          fill="transparent"
          stroke={`url(#${id})`}
          strokeWidth="12"
          strokeDasharray={`${(safeValue / 100) * 326} 326`}
          strokeLinecap="square"
          transform="rotate(-90 60 60)"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-muted-foreground text-xs">Trudność</span>
        <span className="text-foreground text-3xl font-semibold">{Math.round(safeValue)}</span>
        <span className="text-foreground text-xs uppercase">/100</span>
      </div>
    </div>
  );
};

const narrationIcons: Record<string, string> = {
  Wynagrodzenia: market_wynagrodzenie,
  'Styl pracy': market_styl_pracy,
  Wejście: market_wejscie,
  Motywacja: market_motywacja,
  Rekomendacja: market_rekomendacja,
};

type NarrationCardProps = { title: string; text?: string; icon: string };

const NarrationCard = ({ title, text, icon }: NarrationCardProps) => (
  <div className="bg-card rounded-2xl border border-b-5 p-4 shadow-sm">
    <div className="flex items-center gap-3">
      <span className="flex h-8 w-8 items-center justify-center rounded-[7px] border">
        <Image src={icon} alt="" width={20} height={20} />
      </span>
      <p className="text-foreground w-fit rounded-[7px] border px-2 py-1 text-sm">{title}</p>
    </div>
    <p className="text-foreground mt-2 text-sm leading-relaxed">
      {text || 'Brak danych od narratora AI.'}
    </p>
  </div>
);

const SalaryChart = ({ progression }: { progression?: SalaryProgressionDto[] }) => {
  const id = useId();
  const data = (progression ?? []).map((item) => ({
    level: item.careerLevel,
    min: item.minSalary,
    avg: item.averageSalary,
    max: item.maxSalary,
  }));

  return (
    <ResponsiveContainer width="100%" height={260}>
      <AreaChart
        accessibilityLayer={false}
        data={data}
        margin={{ top: 20, right: 20, left: 0, bottom: 0 }}
      >
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4} />
            <stop offset="95%" stopColor="#6366f1" stopOpacity={0.05} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
        <XAxis dataKey="level" tick={{ fill: 'var(--foreground)', fontSize: 12 }} />
        <YAxis tick={{ fill: 'var(--foreground)', fontSize: 12 }} />
        <Tooltip
          itemStyle={{ color: 'var(--foreground)' }}
          contentStyle={{
            background: 'var(--card)',
            color: 'var(--foreground)',
            border: '1px solid var(--border)',
            borderRadius: 7,
          }}
          formatter={(value: number) => formatCurrency(value)}
        />
        <Legend formatter={(label) => <span className="text-foreground text-sm">{label}</span>} />
        <Area type="monotone" dataKey="min" stroke="#0ea5e9" fillOpacity={0} name="Min." />
        <Area type="monotone" dataKey="avg" stroke="#6366f1" fill={`url(#${id})`} name="Średnia" />
        <Area type="monotone" dataKey="max" stroke="#a855f7" fillOpacity={0} name="Maks." />
      </AreaChart>
    </ResponsiveContainer>
  );
};

const WorkAttributesRadar = ({ attributes }: { attributes?: WorkAttributesDto }) => (
  <ResponsiveContainer width="100%" height={260}>
    <RadarChart
      accessibilityLayer={false}
      cx="50%"
      cy="50%"
      outerRadius="80%"
      data={getRadarData(attributes)}
    >
      <PolarGrid stroke="var(--border)" />
      <PolarAngleAxis dataKey="attribute" tick={{ fill: 'var(--foreground)', fontSize: 11 }} />
      <PolarRadiusAxis
        tick={{ fill: '#94a3b8', fontSize: 0 }}
        angle={30}
        domain={[0, 10]}
        opacity={0}
      />
      <Radar name="Natężenie" dataKey="score" stroke="#6366f1" fill="#6366f1" fillOpacity={0.35} />
      <Tooltip
        itemStyle={{ color: 'var(--foreground)' }}
        contentStyle={{
          background: 'var(--card)',
          color: 'var(--foreground)',
          border: '1px solid var(--border)',
          borderRadius: 12,
        }}
        formatter={(value: number) => `${value}/10`}
      />
    </RadarChart>
  </ResponsiveContainer>
);

const IndustryCard = ({
  industry,
  relatedSkills,
}: {
  industry: IndustryStatisticsDto;
  relatedSkills: SkillDemandDto[];
}) => (
  <div className="bg-card rounded-3xl border border-b-5 p-4 shadow-sm sm:p-6">
    <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
      <div>
        <p className="text-foreground w-fit rounded-[3px] px-1 text-sm">Ścieżka kariery</p>
        <h2 className="text-foreground mt-2 text-lg font-semibold sm:text-2xl">
          {industry.industry}
        </h2>
        <div className="text-foreground mt-3 flex flex-wrap gap-2 text-sm">
          <span className="group border-border flex flex-row items-center justify-center overflow-hidden rounded-[7px] border px-3 py-1">
            <div className="mr-2 flex h-4 w-4 flex-col items-center justify-center transition-all group-hover:translate-y-5">
              <ArrowDown className="mr-2 h-4 w-4 transition-all group-hover:translate-y-5" />
            </div>
            <span className="sr-only">Minimum </span>
            <span className="text-foreground font-semibold">
              {formatCurrency(industry.minSalary)}
            </span>
          </span>
          <span className="group border-border flex flex-row items-center justify-center overflow-hidden rounded-[7px] border px-3 py-1">
            <div className="mr-2 flex h-4 w-4 flex-col items-center justify-center transition-all group-hover:-translate-y-5">
              <ArrowUp className="mr-2 h-4 w-4 transition-all group-hover:-translate-y-5" />
            </div>
            <span className="sr-only">Maksimum </span>
            <span className="text-foreground font-semibold">
              {formatCurrency(industry.maxSalary)}
            </span>
          </span>
          {isValidNumber(industry.employmentRate) && (
            <span className="text-foreground rounded-[7px] border border-emerald-900/30 px-3 py-1">
              Łatwość wejścia: {Math.round(industry.employmentRate as number)}/100
            </span>
          )}
          {industry.growthForecast && (
            <span className="text-foreground rounded-[7px] border px-3 py-1">
              Prognoza: {industry.growthForecast}
            </span>
          )}
        </div>
      </div>
      <div className="text-foreground flex flex-wrap gap-2 text-xs">
        {relatedSkills.slice(0, 3).map((skill) => (
          <span
            key={`${skill.skill}-${skill.industry}`}
            className="rounded-[7px] border border-b-5 px-3 py-1"
          >
            {skill.skill}
          </span>
        ))}
      </div>
    </div>

    <div className="mt-6 space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="min-w-0 rounded-2xl border p-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-foreground mb-2 text-base font-semibold">Progresja wynagrodzeń</p>
              <p className="text-foreground w-fit rounded-[3px] px-1 text-sm">Według stażu pracy</p>
            </div>
            <span className="bg-muted text-foreground self-start rounded-[5px] px-2 py-[2px] text-xs">
              PLN
            </span>
          </div>
          {industry.salaryProgression?.length ? (
            <ChartData table={salaryTable(industry.salaryProgression)}>
              <SalaryChart progression={industry.salaryProgression} />
            </ChartData>
          ) : (
            <p className="text-foreground mt-3 text-sm">Brak danych o progresji wynagrodzeń.</p>
          )}
        </div>

        <div className="min-w-0 rounded-2xl border p-4">
          <div className="flex items-center justify-between">
            <p className="text-foreground mb-2 text-base font-semibold">Atrybuty pracy</p>
            <span className="bg-muted text-foreground self-start rounded-[5px] px-2 py-[2px] text-xs">
              0-10
            </span>
          </div>
          {getRadarData(industry.workAttributes).length ? (
            <ChartData table={workTable(industry.workAttributes)}>
              <WorkAttributesRadar attributes={industry.workAttributes} />
            </ChartData>
          ) : (
            <p className="text-foreground mt-3 text-sm">Brak danych o cechach pracy.</p>
          )}
        </div>
      </div>

      <div className="min-w-0 rounded-2xl border p-4">
        <div className="flex items-center justify-between">
          <p className="text-foreground mb-2 text-base font-semibold">Trudność wejścia</p>
          {industry.entryDifficulty?.difficultyLevel && (
            <span
              className={cn(
                'self-start rounded-[5px] bg-[#F3F3F3]! px-2 py-[2px] text-xs text-[#191A23]!',
                difficultyBand(industry.entryDifficulty?.difficultyScore)
              )}
            >
              {industry.entryDifficulty?.difficultyLevel}
            </span>
          )}
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
            <DifficultyGauge value={industry.entryDifficulty?.difficultyScore} />
            <div className="text-foreground space-y-2 text-sm">
              <p className="text-foreground">
                Szacowany czas: {industry.entryDifficulty?.estimatedTimeToReady || '—'}
              </p>
              <p className="text-foreground">
                Brakujące umiejętności: {industry.entryDifficulty?.missingSkillsCount ?? '—'}
              </p>
              {industry.entryDifficulty?.missingSkills?.length ? (
                <ul className="text-foreground list-disc space-y-1 pl-4">
                  {industry.entryDifficulty.missingSkills.map((skill) => (
                    <li key={skill}>{skill}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-muted-foreground">Brak listy umiejętności do nadrobienia.</p>
              )}
            </div>
          </div>

          {industry.entryDifficulty?.explanation && (
            <p className="text-foreground text-sm">{industry.entryDifficulty.explanation}</p>
          )}
        </div>
      </div>
    </div>

    {industry.aiNarrator && (
      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        {recommendations(industry).map((card) => (
          <NarrationCard key={card.title} {...card} icon={narrationIcons[card.title]} />
        ))}
      </div>
    )}
  </div>
);

interface DetailedMarketAnalysisProps {
  initialAnalysis: MarketAnalysisDetailsDto | null;
  initialError: MarketAnalysisDomainError | null;
}

export default function DetailedMarketAnalysis({
  initialAnalysis,
  initialError,
}: DetailedMarketAnalysisProps) {
  const router = useRouter();
  const { handleGenerateNewAnalysis, generateError } = useMarketAnalysisActions();
  const [isDownloading, setIsDownloading] = useState(false);
  const [isConfirmDialogOpen, setIsConfirmDialogOpen] = useState(false);

  const analysis = initialAnalysis;
  const errorObj = generateError || initialError;

  const hasAnalysisContent = hasAnalysisPayload(analysis);
  const requiresCareerPaths = errorObj?.type === 'MissingCareerPaths';
  const showEmptyState = !analysis || !hasAnalysisContent;

  const openAdvisor = () => router.push('/dashboard/assistant');

  if (showEmptyState) {
    return (
      <NoMarketAnalysisState
        requiresCareerPaths={requiresCareerPaths}
        onOpenAdvisor={openAdvisor}
        onGenerate={handleGenerateNewAnalysis}
      />
    );
  }

  const downloadPdf = async () => {
    if (isDownloading || !analysis) return;
    setIsDownloading(true);
    try {
      const { downloadMarketReport } = await import('./MarketAnalysisPdf');
      await downloadMarketReport(analysis);
    } catch {
      toast.error('Nie udało się przygotować PDF.', {
        id: 'market-report-export',
        action: { label: 'Ponów', onClick: () => void downloadPdf() },
      });
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="font-grotesk text-foreground relative mx-auto min-h-screen px-4 py-6 sm:py-10">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 wrap-anywhere">
        <header className="bg-card rounded-3xl border border-b-5 p-5 shadow-sm sm:p-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="w-full md:w-2/3">
              <p className="text-action-link text-sm font-semibold dark:text-violet-300">
                Analiza rynkowa AI
              </p>
              <h1 className="text-foreground mt-2 text-2xl font-semibold sm:text-3xl">
                Szczegółowa analiza rynku pracy
              </h1>
              <p className="text-foreground mt-2 max-w-2xl text-sm">
                {analysisDateLabel(analysis.analyzedAt)}
              </p>
              <p className="text-foreground mt-1 text-sm">
                Wynagrodzenia, cechy pracy i trudność wejścia to szacunki AI.
              </p>
            </div>
            <div className="flex w-full flex-col items-center justify-center gap-3 md:w-1/3">
              <Button
                onClick={() => setIsConfirmDialogOpen(true)}
                className="group bg-action-primary hover:bg-action-primary-hover min-h-12 w-full rounded-[7px] text-white"
                variant="default"
              >
                Generuj nową
                <ArrowRight className="h-4 w-4 transition-all ease-in-out group-hover:translate-x-2" />
              </Button>
              <Button
                onClick={downloadPdf}
                className="text-foreground min-h-12 w-full rounded-[7px] whitespace-normal"
                variant="outline"
                disabled={!analysis || !hasAnalysisContent || isDownloading}
              >
                {isDownloading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span className="ml-2">Tworzenie PDF...</span>
                  </>
                ) : (
                  'Pobierz raport PDF'
                )}
              </Button>
            </div>
          </div>
        </header>

        {analysis && hasAnalysisContent ? (
          <div className="space-y-6">
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="bg-card rounded-3xl border border-b-5 p-5">
                <p className="text-foreground w-fit rounded-[3px] px-1 text-sm">Trendy rynkowe</p>
                <div className="mt-3 space-y-3">
                  {analysis.marketTrends?.map((trend) => (
                    <div
                      key={trend.trendName}
                      className="bg-card rounded-2xl border border-b-5 p-3"
                    >
                      <div className="text-foreground flex items-start justify-between gap-2 text-sm">
                        <div className="w-fit">
                          <span className="leading-none">{trend.trendName}</span>
                          <Separator className="mt-4 mb-3 h-[1.5px]! w-full" />
                        </div>

                        {/* WPŁYW */}
                        <span className="bg-muted text-foreground rounded-[5px] px-2 py-[2px] text-xs">
                          Wpływ
                        </span>
                      </div>

                      <p className="text-foreground mt-2 text-sm">{trend.description}</p>

                      {trend.impact && (
                        <p className="text-muted-foreground mt-1 text-xs">{trend.impact}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-card rounded-3xl border border-b-5 p-5">
                <p className="text-foreground w-fit rounded-[3px] px-1 text-sm">
                  Popyt na umiejętności
                </p>
                <div className="relative">
                  <div className="border-border absolute top-[50px] left-[36px] h-[90%] border-[0.5px]" />
                  <div className="flex w-full flex-row items-center space-x-6 px-6 py-6">
                    <Image src={market_star_big} alt="" width={24} height={24} />
                    <p className="text-lg font-semibold md:text-3xl">Ściągawka</p>
                  </div>
                  <div className="mt-3 grid gap-6 sm:grid-cols-1">
                    {analysis.skillDemand?.map((skill) => (
                      <div
                        key={`${skill.skill}-${skill.industry}`}
                        className="flex items-center gap-4 rounded-2xl border p-4"
                      >
                        {/* Lewa strona – miejsce na zdjęcie/ikonę */}
                        <div className="flex h-10 w-10 shrink-0 items-start justify-center">
                          <Image src={market_star_small} alt="" width={20} height={20} />
                        </div>

                        {/* Prawa strona – kontent */}
                        <div className="w-full">
                          <div className="text-foreground flex flex-wrap items-center justify-between gap-2 text-lg font-semibold">
                            <span>{skill.skill}</span>
                            <span className="bg-muted text-foreground rounded-[5px] px-2 py-[2px] text-xs">
                              {skill.demandLevel}
                            </span>
                          </div>
                          <p className="text-muted-foreground mt-1 text-xs">{skill.industry}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-5">
              {analysis.industryStatistics?.map((industry) => (
                <IndustryCard
                  key={industry.industry}
                  industry={industry}
                  relatedSkills={
                    analysis.skillDemand?.filter((skill) => skill.industry === industry.industry) ??
                    []
                  }
                />
              ))}
            </div>
          </div>
        ) : null}
      </div>
      <MarketAnalysisCostConfirmationDialog
        open={isConfirmDialogOpen}
        onOpenChange={setIsConfirmDialogOpen}
        onConfirm={handleGenerateNewAnalysis}
      />
    </div>
  );
}
