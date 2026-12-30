'use client';

import { Info } from 'lucide-react';

import { AttributesRadar, type AttributesRadarItem } from '@/components/ui/attributes-radar';
import { cn } from '@/lib/utils';

import {
  DashboardCard,
  DashboardCardContent,
  DashboardCardHeader,
  DashboardCardTitle,
} from './dashboard-card';

export default function AttributesCard({
  data,
  className,
}: {
  data?: AttributesRadarItem[] | null;
} & React.ComponentProps<'div'>) {
  return (
    <DashboardCard className={cn('gap-0 pb-1', className)}>
      <DashboardCardHeader>
        <DashboardCardTitle>Atrybuty Profilu</DashboardCardTitle>
      </DashboardCardHeader>
      {data && (
        <DashboardCardContent className="min-w-0 p-0">
          <AttributesRadar
            data={data}
            height={325}
            name="Poziom"
            maxScore={100}
            formatScore={(score) => `${score}%`}
            colors={{
              grid: 'var(--dashboard-accent-foreground)',
              label: 'var(--dashboard-primary-foreground)',
              score: 'var(--dashboard-primary)',
              tooltipBorder: 'var(--dashboard-border)',
            }}
          />
        </DashboardCardContent>
      )}
      {!data && (
        <div className="flex h-full justify-center">
          <p className="text-dashboard-secondary-foreground flex items-center gap-2 py-8 text-center">
            <Info />
            Uzupełnij profil aby wyświetlić statystyki
          </p>
        </div>
      )}
    </DashboardCard>
  );
}
