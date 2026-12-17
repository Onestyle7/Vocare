import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

import type { BillingPeriod } from '../constants';
import type { PricingPlan } from '../types';

export function ConfirmPricingChoice({
  plan,
  period,
  trialDays,
  onClose,
  onConfirm,
  pending,
}: {
  plan: PricingPlan;
  period: BillingPeriod;
  trialDays: number | null;
  onClose: () => void;
  onConfirm: () => void;
  pending: boolean;
}) {
  const price = new Intl.NumberFormat('pl-PL', { style: 'currency', currency: 'PLN' }).format(
    plan.price
  );
  const interval = period === 'quarterly' ? 'co 3 miesiące' : 'co miesiąc';
  const terms =
    plan.type === 'tokens'
      ? `Zapłacisz jednorazowo ${price}. Pakiet nie odnawia się automatycznie.`
      : trialDays
        ? `Przez ${trialDays} dni korzystasz bez opłat. Po okresie próbnym subskrypcja odnowi się automatycznie za ${price} ${interval}, dopóki jej nie anulujesz.`
        : `Ten plan nie obejmuje okresu próbnego na Twoim koncie. Dziś zapłacisz ${price}. Subskrypcja będzie odnawiać się automatycznie za ${price} ${interval}, dopóki jej nie anulujesz.`;

  return (
    <AlertDialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <AlertDialogContent className="font-poppins">
        <AlertDialogHeader>
          <AlertDialogTitle>
            {plan.type === 'tokens'
              ? plan.name
              : period === 'quarterly'
                ? 'Premium kwartalnie'
                : 'Premium miesięcznie'}
          </AlertDialogTitle>
          <AlertDialogDescription className="text-foreground/80 text-base leading-relaxed">
            {terms}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="min-h-11">Wróć do planów</AlertDialogCancel>
          <AlertDialogAction className="min-h-11" disabled={pending} onClick={onConfirm}>
            Przejdź do płatności
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
