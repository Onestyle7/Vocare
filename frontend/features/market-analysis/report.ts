import type {
  IndustryStatisticsDto,
  SalaryProgressionDto,
  WorkAttributesDto,
} from '@/lib/types/marketAnalysis';

const dateFormat = new Intl.DateTimeFormat('pl-PL', {
  dateStyle: 'long',
  timeZone: 'Europe/Warsaw',
});

export function analysisDateLabel(timestamp?: string | null) {
  const date = timestamp && new Date(timestamp);
  return date && Number.isFinite(date.getTime())
    ? `Analiza z ${dateFormat.format(date)}`
    : 'Data analizy niedostępna';
}

export const exportDateLabel = (now: Date) => `Eksport z ${dateFormat.format(now)}`;

const amount = new Intl.NumberFormat('pl-PL');
export const isValidNumber = (value?: number | null): value is number =>
  typeof value === 'number' && Number.isFinite(value);

export const formatCurrency = (value?: number | null) =>
  isValidNumber(value) ? `${amount.format(value)} PLN` : '—';

const workAttributeLabels: Record<keyof WorkAttributesDto, string> = {
  stressLevel: 'Stres',
  analyticalThinking: 'Analityka',
  creativity: 'Kreatywność',
  teamwork: 'Zespół',
  independence: 'Samodzielność',
  routineVsDynamic: 'Dynamika',
  customerFacing: 'Kontakt z klientem',
  technicalDepth: 'Głębokość techniczna',
};

export const getRadarData = (attributes?: WorkAttributesDto) =>
  Object.entries(workAttributeLabels)
    .map(([key, attribute]) => ({
      attribute,
      score: attributes?.[key as keyof WorkAttributesDto],
    }))
    .filter((item): item is { attribute: string; score: number } => isValidNumber(item.score));

export type ChartTable = {
  title: string;
  description: string;
  columns: [string, string];
  rows: [string, string][];
};

export const salaryTable = (progression: SalaryProgressionDto[] = []): ChartTable => ({
  title: 'Wynagrodzenia według poziomu',
  description: 'Miesięczne kwoty brutto na umowie o pracę.',
  columns: ['Poziom i staż', 'Wynagrodzenie'],
  rows: progression.map((step) => [
    [step.careerLevel, step.yearsOfExperience].filter(Boolean).join('\n'),
    [
      `Min. ${formatCurrency(step.minSalary)}`,
      `Średnia ${formatCurrency(step.averageSalary)}`,
      `Maks. ${formatCurrency(step.maxSalary)}`,
    ].join('\n'),
  ]),
});

export const workTable = (attributes?: WorkAttributesDto): ChartTable => ({
  title: 'Atrybuty pracy',
  description: 'Wyższa ocena oznacza większe natężenie danej cechy, np. więcej stresu.',
  columns: ['Cecha', 'Ocena'],
  rows: getRadarData(attributes).map(({ attribute, score }) => [attribute, `${score}/10`]),
});

export function recommendations({ aiNarrator }: IndustryStatisticsDto) {
  if (!aiNarrator) return [];
  return [
    { title: 'Wynagrodzenia', text: aiNarrator.salaryInsight },
    { title: 'Styl pracy', text: aiNarrator.workStyleInsight },
    { title: 'Wejście', text: aiNarrator.entryAdvice },
    { title: 'Motywacja', text: aiNarrator.motivationalMessage },
    { title: 'Rekomendacja', text: aiNarrator.personalizedRecommendation },
  ].filter(({ text }) => text);
}
