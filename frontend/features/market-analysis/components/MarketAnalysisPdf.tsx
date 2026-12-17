import { Document, Font, Page, pdf, StyleSheet, Text, View } from '@react-pdf/renderer';

import type { MarketAnalysisDetailsDto } from '@/lib/types/marketAnalysis';

import {
  analysisDateLabel,
  type ChartTable,
  exportDateLabel,
  formatCurrency,
  isValidNumber,
  recommendations,
  salaryTable,
  workTable,
} from '../report';

Font.register({
  family: 'SpaceGrotesk',
  fonts: [
    { src: '/fonts/grotesk/SpaceGrotesk-Regular.ttf', fontWeight: 400 },
    { src: '/fonts/grotesk/SpaceGrotesk-Bold.ttf', fontWeight: 700 },
  ],
});

const style = StyleSheet.create({
  page: {
    fontFamily: 'SpaceGrotesk',
    color: '#222134',
    padding: 44,
    paddingBottom: 54,
    fontSize: 10,
    lineHeight: 1.38,
  },
  title: { fontWeight: 700, fontSize: 23, lineHeight: 1.35, marginBottom: 8 },
  heading: {
    fontWeight: 700,
    color: '#5934a2',
    fontSize: 16,
    lineHeight: 1.3,
    marginTop: 15,
    marginBottom: 5,
  },
  label: { fontWeight: 700, fontSize: 11, marginTop: 10, marginBottom: 2 },
  muted: { color: '#525168', marginBottom: 6 },
  head: { backgroundColor: '#eeeafa', fontWeight: 700 },
  row: {
    flexDirection: 'row',
    borderBottomWidth: 0.6,
    borderBottomColor: '#d8d6e1',
    paddingVertical: 2,
    paddingHorizontal: 8,
  },
  left: { width: '42%', paddingRight: 10 },
  right: { width: '58%' },
  footer: {
    position: 'absolute',
    left: 44,
    width: 507,
    top: 798,
    fontSize: 9,
    color: '#525168',
    borderTopWidth: 0.6,
    borderTopColor: '#d8d6e1',
    paddingTop: 6,
  },
});

function DataTable({ table }: { table: ChartTable }) {
  if (!table.rows.length) return null;
  // Keep the headings with the data and repeat column labels on long tables.
  const rowsPerBlock = 8;
  return Array.from({ length: Math.ceil(table.rows.length / rowsPerBlock) }, (_, block) => (
    <View key={block} wrap={false}>
      <Text style={style.label}>
        {table.title}
        {block > 0 ? ' (ciąg dalszy)' : ''}
      </Text>
      {block === 0 && <Text style={style.muted}>{table.description}</Text>}
      <View style={[style.row, style.head]}>
        <Text style={style.left}>{table.columns[0]}</Text>
        <Text style={style.right}>{table.columns[1]}</Text>
      </View>
      {table.rows
        .slice(block * rowsPerBlock, (block + 1) * rowsPerBlock)
        .map(([label, value], i) => (
          <View key={i} style={style.row}>
            <Text style={style.left}>{label}</Text>
            <Text style={style.right}>{value}</Text>
          </View>
        ))}
    </View>
  ));
}

function MarketReport({
  analysis,
  exportedAt,
}: {
  analysis: MarketAnalysisDetailsDto;
  exportedAt: Date;
}) {
  return (
    <Document title="Analiza rynku pracy" author="Vocare" language="pl-PL">
      <Page size="A4" style={style.page}>
        <Text
          style={style.footer}
          fixed
          render={({ pageNumber, totalPages }) =>
            `Vocare    /    Analiza rynku pracy     ·     ${pageNumber} z ${totalPages}`
          }
        />
        <Text style={style.title}>Analiza rynku pracy</Text>
        <Text style={style.muted}>
          {analysisDateLabel(analysis.analyzedAt)} · {exportDateLabel(exportedAt)}
        </Text>
        <Text>
          Wyniki analizy AI są szacunkowe. Data analizy oznacza dzień przygotowania raportu.
        </Text>
        {analysis.marketTrends.length > 0 && (
          <Text style={style.heading} minPresenceAhead={48}>
            Trendy rynkowe
          </Text>
        )}
        {analysis.marketTrends.map((trend, i) => (
          <View key={i}>
            <Text style={style.label} minPresenceAhead={30}>
              {trend.trendName}
            </Text>
            <Text>{trend.description}</Text>
            {trend.impact && <Text>Wpływ — {trend.impact}</Text>}
          </View>
        ))}
        <DataTable
          table={{
            title: 'Popyt na umiejętności',
            description: 'Zapotrzebowanie według ścieżki kariery.',
            columns: ['Umiejętność', 'Popyt i ścieżka'],
            rows: analysis.skillDemand.map((skill) => [
              skill.skill,
              [skill.demandLevel, skill.industry].filter(Boolean).join(' · '),
            ]),
          }}
        />
        {analysis.industryStatistics.map((industry, i) => {
          const entry = industry.entryDifficulty;
          return (
            <View key={i}>
              <Text style={style.heading} minPresenceAhead={136}>
                {industry.industry}
              </Text>
              <Text>
                Wynagrodzenie brutto na miesiąc — {formatCurrency(industry.minSalary)} –{' '}
                {formatCurrency(industry.maxSalary)}
              </Text>
              {isValidNumber(industry.employmentRate) && (
                <Text>Łatwość wejścia — {Math.round(industry.employmentRate)}/100</Text>
              )}
              {industry.growthForecast && <Text>Prognoza — {industry.growthForecast}</Text>}
              <DataTable table={salaryTable(industry.salaryProgression)} />
              <DataTable table={workTable(industry.workAttributes)} />
              {entry && (
                <View wrap={(entry.explanation?.length ?? 0) > 400}>
                  <View wrap={false}>
                    <Text style={style.label}>Trudność wejścia</Text>
                    <Text>
                      {[
                        entry.difficultyLevel,
                        isValidNumber(entry.difficultyScore) && `${entry.difficultyScore}/100`,
                        entry.estimatedTimeToReady,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </Text>
                    {isValidNumber(entry.matchingSkillsCount) && (
                      <Text>Dopasowane umiejętności — {entry.matchingSkillsCount}</Text>
                    )}
                    <Text>
                      Brakujące umiejętności —{' '}
                      {entry.missingSkills?.join(', ') || (entry.missingSkillsCount ?? '—')}
                    </Text>
                  </View>
                  <Text>{entry.explanation}</Text>
                </View>
              )}
              {recommendations(industry).map(({ title, text }) => (
                <View key={title}>
                  <Text style={style.label} minPresenceAhead={30}>
                    {title}
                  </Text>
                  <Text>{text}</Text>
                </View>
              ))}
            </View>
          );
        })}
      </Page>
    </Document>
  );
}

export async function downloadMarketReport(analysis: MarketAnalysisDetailsDto) {
  const blob = await pdf(<MarketReport analysis={analysis} exportedAt={new Date()} />).toBlob();
  const url = URL.createObjectURL(blob);
  try {
    const link = document.createElement('a');
    link.download = 'vocare-market-analysis.pdf';
    link.href = url;
    link.click();
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }
}
