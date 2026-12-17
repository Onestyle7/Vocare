'use client';

import { Info } from 'lucide-react';
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';

import { cn } from '@/lib/utils';

import {
  DashboardCard,
  DashboardCardContent,
  DashboardCardHeader,
  DashboardCardTitle,
} from './dashboard-card';

export interface AttributesCardDataItem {
  attribute: string;
  score: number;
}

export default function AttributesCard({
  data,
  className,
}: {
  data?: AttributesCardDataItem[] | null;
} & React.ComponentProps<'div'>) {
  return (
    <DashboardCard className={cn('gap-0 pb-1', className)}>
      <DashboardCardHeader>
        <DashboardCardTitle>Atrybuty profilu</DashboardCardTitle>
      </DashboardCardHeader>
      {data?.length ? (
        <DashboardCardContent className="@container min-w-0 p-0">
          <dl className="space-y-4 px-6 pt-3 pb-6 text-sm @min-[540px]:sr-only">
            {data.map(({ attribute, score }) => (
              <div
                key={attribute}
                className="grid grid-cols-[1fr_auto] items-baseline gap-x-3 gap-y-1.5"
              >
                <dt className="min-w-0 wrap-anywhere">{attribute}</dt>
                <dd className="contents">
                  <span className="text-foreground font-semibold tabular-nums">{score}%</span>
                  <span
                    aria-hidden="true"
                    className="bg-foreground/10 col-span-2 h-1.5 overflow-hidden rounded-full"
                  >
                    <span
                      className="bg-dashboard-primary block h-full rounded-full"
                      style={{ width: `${Math.min(100, Math.max(0, score))}%` }}
                    />
                  </span>
                </dd>
              </div>
            ))}
          </dl>
          <div aria-hidden="true" className="hidden @min-[540px]:block">
            <ResponsiveContainer width="100%" height={325}>
              <RadarChart
                accessibilityLayer={false}
                cx="50%"
                cy="50%"
                outerRadius="70%"
                data={data}
              >
                <PolarGrid stroke="var(--dashboard-accent-foreground)" />
                <PolarAngleAxis
                  dataKey="attribute"
                  tick={{ fill: 'var(--dashboard-primary-foreground)', fontSize: 11 }}
                />
                <PolarRadiusAxis
                  tick={{ fill: 'var(--dashboard-primary-gradient)', fontSize: 0 }}
                  angle={30}
                  domain={[0, 100]}
                  opacity={0}
                />
                <Radar
                  name="Poziom"
                  dataKey="score"
                  stroke="var(--dashboard-primary)"
                  fill="var(--dashboard-primary)"
                  fillOpacity={0.35}
                />
                <Tooltip
                  contentStyle={{
                    background: 'var(--card)',
                    color: 'var(--card-foreground)',
                    border: '1px solid var(--dashboard-border)',
                    borderRadius: 12,
                  }}
                  itemStyle={{ color: 'var(--card-foreground)' }}
                  formatter={(value: number) => `${value}%`}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </DashboardCardContent>
      ) : (
        <div className="flex h-full justify-center">
          <p className="text-dashboard-secondary-foreground flex items-center gap-2 py-8 text-center">
            <Info />
            Uzupełnij profil, aby zobaczyć statystyki.
          </p>
        </div>
      )}
    </DashboardCard>
  );
}
