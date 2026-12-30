import type { LucideIcon } from 'lucide-react';

import { cn } from '@/lib/utils';

export type HeroFeature = { icon: LucideIcon; label: string };

type HeroFeaturesProps = {
  features: HeroFeature[];
  /** Breakpoint at which the hero's text column switches from centered to left-aligned. */
  alignFrom?: 'lg' | 'xl';
  className?: string;
};

// Centered column: three equal columns, so the icons stay evenly spaced when a label wraps.
// Left-aligned column: items as wide as their labels, so the row starts and ends flush with the line.
const listAlign = {
  lg: 'lg:mx-0 lg:mt-12 lg:flex lg:justify-between lg:gap-4 lg:text-[13px] xl:text-[14px]',
  xl: 'xl:mx-0 xl:mt-12 xl:flex xl:justify-between xl:gap-4',
};

/** What the product covers, under the hero buttons. Same width as the hero paragraph above it. */
const HeroFeatures = ({ features, alignFrom = 'lg', className }: HeroFeaturesProps) => (
  <ul
    className={cn(
      'mx-auto mt-8 grid w-full max-w-124.5 grid-cols-3 gap-2 border-t border-white/8 pt-5 text-center text-[12px] leading-snug text-[#C5C7D4] min-[360px]:text-[13px] sm:mt-10 sm:gap-6 sm:text-[14px]',
      listAlign[alignFrom],
      className
    )}
  >
    {features.map(({ icon: Icon, label }) => (
      <li key={label} className="flex flex-col items-center gap-2">
        <Icon aria-hidden size={24} strokeWidth={1.6} className="shrink-0 text-[#AAA5FF]" />
        {label}
      </li>
    ))}
  </ul>
);

export default HeroFeatures;
