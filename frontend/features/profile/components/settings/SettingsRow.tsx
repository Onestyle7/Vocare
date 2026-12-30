import type { ReactNode } from 'react';

import { FormDescription, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { cn } from '@/lib/utils';

const ROW_CLASS =
  'grid gap-3 border-b border-dotted border-white/15 py-6 last:border-b-0 md:grid-cols-[minmax(0,17rem)_minmax(0,32rem)] md:gap-10';

/** Wiersz pola formularza: etykieta z opisem po lewej, kontrolka po prawej. */
export function SettingsField({
  label,
  hint,
  required = false,
  children,
}: {
  label: string;
  hint?: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <FormItem className={ROW_CLASS}>
      <div className="space-y-1">
        <FormLabel className="text-dashboard-primary-foreground gap-0.5 text-sm leading-5 font-medium">
          {label}
          {required && (
            <span aria-hidden="true" className="text-dashboard-primary">
              *
            </span>
          )}
        </FormLabel>
        {hint && (
          <FormDescription className="text-dashboard-secondary-foreground leading-5">
            {hint}
          </FormDescription>
        )}
      </div>
      <div className="min-w-0 space-y-2">
        {children}
        <FormMessage />
      </div>
    </FormItem>
  );
}

/** Wiersz z akcją (bez pola formularza), np. wylogowanie. */
export function SettingsAction({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className={cn(ROW_CLASS, 'md:items-center')}>
      <div className="space-y-1 text-sm leading-5">
        <p className="text-dashboard-primary-foreground font-medium">{title}</p>
        <p className="text-dashboard-secondary-foreground">{description}</p>
      </div>
      <div>{children}</div>
    </div>
  );
}
