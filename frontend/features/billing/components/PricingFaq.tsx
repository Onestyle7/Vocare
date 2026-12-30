import Link from 'next/link';

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { GENERATE_CV_FROM_PROFILE_PRICE, TAILOR_CV_PRICE } from '@/features/resume/constants';

import {
  ASSISTANT_RECOMMENDATIONS_PRICE,
  CONSENT_DISCOUNT_PERCENT,
  CONSENT_DISCOUNT_VALIDITY_DAYS,
  DEFAULT_TRIAL_DAYS,
  MARKET_ANALYSIS_PRICE,
  premiumQuarterlyVariant,
  pricingPlans,
  TOKEN_PACKAGE_SIZE,
} from '../constants';

// Mirrors `ANALYZE_CV_PRICE` in CvAnalysisDrawer and the "AnalyzeCv" row of the
// backend ServiceCosts table.
const ANALYZE_CV_PRICE = 10;

const TOKEN_COSTS = [
  { name: 'Rekomendacje ścieżek kariery', tokens: ASSISTANT_RECOMMENDATIONS_PRICE },
  { name: 'Analiza rynku pracy', tokens: MARKET_ANALYSIS_PRICE },
  { name: 'Generowanie CV na podstawie profilu', tokens: GENERATE_CV_FROM_PROFILE_PRICE },
  { name: 'Dopasowanie CV do oferty pracy', tokens: TAILOR_CV_PRICE },
  { name: 'Ocena jakości CV', tokens: ANALYZE_CV_PRICE },
];

const premiumPlan = pricingPlans.find((plan) => plan.type === 'subscription');
const tokenPlan = pricingPlans.find((plan) => plan.type === 'tokens');

const premiumPrices = [
  premiumPlan ? `${premiumPlan.price} zł za miesiąc` : null,
  premiumQuarterlyVariant.priceId ? `${premiumQuarterlyVariant.price} zł za 3 miesiące` : null,
]
  .filter(Boolean)
  .join(' albo ');

// Answers follow the Terms of Service (Tokeny, Subskrypcja Premium, Rabat za
// zgodę marketingową, Prawo odstąpienia). Update both together.
const QUESTIONS = [
  {
    question: 'Czym jest token?',
    answer: `Token to jednostka, którą płacisz za funkcje AI w Vocare. ${
      tokenPlan
        ? `Pakiet ${TOKEN_PACKAGE_SIZE} tokenów kosztuje ${tokenPlan.price} zł i jest płatny jednorazowo. `
        : ''
    }Koszt funkcji widzisz przed jej uruchomieniem i musisz go potwierdzić. Tokeny są pobierane dopiero po wykonaniu usługi.`,
  },
  {
    question: 'Co się dzieje, gdy tokeny się skończą?',
    answer:
      'Funkcje AI są niedostępne do czasu dokupienia pakietu albo włączenia Premium. Kreator CV działa dalej, a zapisane CV i roadmapy zostają na koncie. Niewykorzystane tokeny nie wygasają przez cały okres istnienia konta.',
  },
  {
    question: 'Czy w Premium zużywam tokeny?',
    answer:
      'Nie. Dopóki subskrypcja Premium jest aktywna, funkcje objęte planem nie zmniejszają salda tokenów. Kupione wcześniej tokeny czekają na koncie.',
  },
  {
    question: 'Jak działa okres próbny?',
    answer: `Premium testujesz przez ${DEFAULT_TRIAL_DAYS} dni za 0 zł. Start wymaga podania metody płatności. Jeśli nie anulujesz przed końcem okresu próbnego, w dniu jego zakończenia pobieramy pierwszą opłatę (${premiumPrices}), a subskrypcja odnawia się automatycznie. Okres próbny przysługuje jednej osobie raz.`,
  },
  {
    question: 'Jak zrezygnować z subskrypcji?',
    answer:
      'Subskrypcję anulujesz w każdej chwili w ustawieniach płatności na koncie albo mailowo. Dostęp do Premium zachowujesz do końca opłaconego okresu, potem konto przechodzi na plan Free. Przez 14 dni od pierwszego zakupu możesz też odstąpić od umowy i otrzymać zwrot całej ceny.',
  },
  {
    question: 'Jak mogę zapłacić?',
    answer:
      'Za pakiet tokenów zapłacisz kartą, BLIK-iem albo Apple Pay. Subskrypcja odnawia się z metody płatności podanej przy zakupie. Plan Free nie wymaga karty.',
  },
  {
    question: 'Jak dostać rabat na tokeny?',
    answer: `Za zgodę na informacje marketingowe dostajesz jednorazowo ${CONSENT_DISCOUNT_PERCENT}% rabatu na jeden pakiet tokenów. Rabat jest ważny ${CONSENT_DISCOUNT_VALIDITY_DAYS} dni od przyznania i nalicza się automatycznie przy płatności. Nie obejmuje subskrypcji Premium.`,
  },
];

/**
 * Answers to the questions people have before paying. Plain visible text, no
 * FAQPage markup: Google retired that rich result in May 2026.
 */
export function PricingFaq() {
  return (
    <section
      aria-labelledby="pricing-faq-title"
      className="font-poppins mx-auto w-full max-w-3xl px-4 pb-16 text-[#F1F4FF] md:px-6 md:pb-24"
    >
      <h2 id="pricing-faq-title" className="text-center text-2xl font-medium md:text-4xl">
        Jak działają plany i tokeny
      </h2>

      <div className="mt-10 rounded-2xl border border-white/10 bg-[#16171B] px-5 py-5 md:px-6 md:py-6">
        <h3 id="token-costs-title" className="text-lg font-medium">
          Ile kosztują funkcje AI?
        </h3>
        <table
          aria-labelledby="token-costs-title"
          className="mt-4 w-full text-left text-sm md:text-base"
        >
          <thead className="text-xs text-white/60 md:text-sm">
            <tr className="border-b border-white/10">
              <th scope="col" className="pb-3 font-normal">
                Funkcja
              </th>
              <th scope="col" className="pb-3 pl-4 text-right font-normal">
                Tokeny
              </th>
              <th scope="col" className="hidden pb-3 pl-6 text-right font-normal sm:table-cell">
                Z pakietu {TOKEN_PACKAGE_SIZE}
              </th>
              <th scope="col" className="hidden pb-3 pl-6 text-right font-normal sm:table-cell">
                W Premium
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {TOKEN_COSTS.map(({ name, tokens }) => {
              const uses = `${Math.floor(TOKEN_PACKAGE_SIZE / tokens)}×`;
              return (
                <tr key={name}>
                  <th scope="row" className="py-3.5 font-light">
                    {name}
                    {/* Phones drop the two right columns: the same facts go under the name. */}
                    <span className="mt-1 block text-xs text-white/60 sm:hidden">
                      {uses} z pakietu ·{' '}
                      <span className="text-[#9D9BFF]">w Premium bez tokenów</span>
                    </span>
                  </th>
                  <td className="py-3.5 pl-4 text-right align-top font-medium tabular-nums sm:align-middle">
                    {tokens}
                  </td>
                  <td className="hidden py-3.5 pl-6 text-right font-light text-white/70 tabular-nums sm:table-cell">
                    {uses}
                  </td>
                  <td className="hidden py-3.5 pl-6 text-right text-[#9D9BFF] sm:table-cell">
                    w cenie
                  </td>
                </tr>
              );
            })}
            <tr>
              <th scope="row" className="py-3.5 font-light">
                Kreator CV: edycja i pobieranie PDF
                <span className="mt-1 block text-xs text-[#9D9BFF] sm:hidden">
                  Za darmo w każdym planie
                </span>
              </th>
              <td className="py-3.5 pl-4 text-right align-top font-medium tabular-nums sm:align-middle">
                0
              </td>
              <td
                colSpan={2}
                className="hidden py-3.5 pl-6 text-right text-[#9D9BFF] sm:table-cell"
              >
                Za darmo w każdym planie
              </td>
            </tr>
          </tbody>
        </table>
        <p className="mt-4 border-t border-white/10 pt-4 text-sm font-light text-white/60">
          Tokeny pobieramy dopiero po wykonaniu usługi. Nie wygasają.
        </p>
      </div>

      <Accordion className="mt-6 rounded-2xl border border-white/10 bg-[#16171B] px-5 md:px-6">
        {QUESTIONS.map(({ question, answer }) => (
          <AccordionItem key={question} value={question} className="border-white/10">
            <AccordionTrigger className="items-center py-5 text-base font-medium hover:no-underline md:text-lg">
              {question}
            </AccordionTrigger>
            {/* hiddenUntilFound keeps closed answers in the HTML (crawlers, Ctrl+F opens them). */}
            <AccordionContent
              hiddenUntilFound
              className="pb-5 text-sm leading-relaxed font-light text-white/70 md:text-base"
            >
              {answer}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>

      <p className="mt-8 text-center text-sm font-light text-white/60">
        Pełne zasady znajdziesz w{' '}
        <Link href="/terms-of-service" className="text-white underline underline-offset-4">
          Regulaminie
        </Link>
        .
      </p>
    </section>
  );
}
