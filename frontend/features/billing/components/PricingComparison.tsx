import { ChevronRight } from 'lucide-react';

import { TAILOR_CV_PRICE } from '@/features/resume/constants';

import { FREE_CV_LIMIT, TOKEN_PACK_SIZE } from '../constants';
import type { PricingPlan } from '../types';

const options = [
  { type: 'free', label: 'Bezpłatnie', detail: `Ręczna edycja do ${FREE_CV_LIMIT} CV` },
  {
    type: 'tokens',
    label: 'Jednorazowy pakiet',
    detail: `${TOKEN_PACK_SIZE} tokenów bez odnowień`,
  },
  { type: 'subscription', label: 'Stały dostęp', detail: 'Premium z automatycznym odnowieniem' },
] as const;

export function PricingComparison({
  plans,
  trialDays,
}: {
  plans: PricingPlan[];
  trialDays: number | null;
}) {
  return (
    <nav
      aria-label="Porównaj opcje płatności"
      className="font-poppins bg-card text-card-foreground mx-auto mb-6 max-w-xl rounded-3xl border px-4 py-2 lg:hidden"
    >
      <ul className="divide-y">
        {options.map(({ type, label, detail }) => {
          const plan = plans.find((option) => option.type === type);
          if (!plan) return null;
          return (
            <li key={type}>
              <a
                className="flex items-center gap-1 rounded-md py-3 focus-visible:outline-2 focus-visible:outline-offset-2"
                href={`#plan-${type}`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-1 gap-y-0.5 text-sm font-medium">
                    <span>{label}</span>
                    <span className="font-semibold tabular-nums">
                      {plan.price.toLocaleString('pl-PL', { maximumFractionDigits: 2 })} zł
                      {type === 'subscription' && ` ${plan.priceLabel}`}
                    </span>
                  </div>
                  <span className="text-muted-foreground mt-1 block text-xs leading-relaxed">
                    {type === 'subscription' && trialDays
                      ? `Pierwsze ${trialDays} dni bez opłat. `
                      : ''}
                    {detail}
                  </span>
                  {plan.discount && (
                    <span className="text-muted-foreground block text-xs leading-relaxed">
                      Najniższa cena z 30 dni przed obniżką {plan.discount.originalPrice} zł
                    </span>
                  )}
                </div>
                <ChevronRight
                  className="text-muted-foreground size-4 shrink-0"
                  aria-hidden="true"
                />
              </a>
            </li>
          );
        })}
      </ul>
      <p className="bg-muted mb-2 rounded-xl p-3 text-sm leading-relaxed">
        Dopasowanie CV do jednej oferty kosztuje <strong>{TAILOR_CV_PRICE} tokenów</strong>.
        Najmniejszy pakiet zawiera {TOKEN_PACK_SIZE} tokenów. W Premium dopasowanie jest w cenie.
      </p>
    </nav>
  );
}
