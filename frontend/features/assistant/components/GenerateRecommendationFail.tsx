import { ArrowRight, Compass, FileText } from 'lucide-react';
import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { CV_LIST_PATH } from '@/features/auth/tool-destination';
import { useTokenBalanceContext } from '@/features/billing/components/SubscriptionTokenProvider';
import { ASSISTANT_RECOMMENDATIONS_PRICE } from '@/features/billing/constants';

export default function GenerateRecommendationFail() {
  const { hasActiveSubscription } = useTokenBalanceContext();

  return (
    <section className="font-poppins mx-auto flex max-w-2xl flex-col gap-5 px-4 py-8 sm:px-6 sm:py-14">
      <Compass aria-hidden className="size-10 text-violet-700 dark:text-violet-300" />
      <h1 className="text-foreground text-3xl font-semibold tracking-tight">
        Jakie zawody do Ciebie pasują?
      </h1>
      <p className="text-muted-foreground leading-relaxed">
        Uzupełnij profil ręcznie lub zaimportuj CV. Na podstawie Twoich umiejętności i doświadczenia
        doradca zaproponuje kierunki kariery.
      </p>
      <div className="bg-card text-card-foreground space-y-4 rounded-2xl border p-5 sm:p-6">
        <h2 className="text-xl font-semibold">Zacznij od profilu</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Uzupełnienie profilu jest bezpłatne.{' '}
          {hasActiveSubscription
            ? 'Rekomendacje AI są dostępne w Twoim planie.'
            : `Wygenerowanie rekomendacji AI kosztuje ${ASSISTANT_RECOMMENDATIONS_PRICE} tokenów. Przed rozpoczęciem poprosimy Cię o potwierdzenie.`}
        </p>
        <div className="flex flex-wrap items-center gap-4">
          <Button
            asChild
            className="min-h-11 w-full bg-[#6741ca] text-white hover:bg-[#5733b9] sm:w-auto"
          >
            <Link href="/dashboard/profile">
              Przejdź do profilu <ArrowRight aria-hidden />
            </Link>
          </Button>
          <Link className="text-sm underline underline-offset-4" href="/privacy-policy">
            Jak chronimy Twoje dane?
          </Link>
        </div>
      </div>
      <div className="border-border flex flex-wrap items-center justify-between gap-3 border-t pt-5">
        <p className="text-muted-foreground text-sm">CV możesz utworzyć bez profilu.</p>
        <Button asChild variant="outline" className="min-h-11 w-full sm:w-auto">
          <Link href={CV_LIST_PATH}>
            <FileText aria-hidden />
            Otwórz kreator CV
          </Link>
        </Button>
      </div>
    </section>
  );
}
