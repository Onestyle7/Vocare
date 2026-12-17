import { Check } from 'lucide-react';
import type { Metadata } from 'next';

import SkipToContent from '@/components/SupportComponents/SkipToContent';
import { DEFAULT_TRIAL_DAYS, pricingPlans } from '@/features/billing/constants';
import { CampaignFooter } from '@/features/marketing/components/CampaignFooter';
import { CampaignHeader } from '@/features/marketing/components/CampaignHeader';
import { buildMarketingMetadata } from '@/features/marketing/utils/metadata';

import { SignUpCta } from './components/SignUpCta';

// Landing page for ads. One action only: a free account, no card.
// Copy must match the ads: free CV creator, CV analysis and job matching in the trial.
// Never call the CV analysis free – it is part of the paid plan.

const PREMIUM_PRICE = pricingPlans.find((plan) => plan.type === 'subscription')?.price ?? 29;
const TRIAL_TERMS = `0 zł przez ${DEFAULT_TRIAL_DAYS} dni, potem ${PREMIUM_PRICE} zł/mies.`;

const CV_CREATOR_VIDEO = '/videos/Kreator%20CV%20Motion%20Design.mp4';
const CV_CREATOR_POSTER = '/videos/kreator-cv-poster.webp';

const GRADIENT_TEXT =
  'bg-[linear-gradient(180deg,#9296FD_0%,#8491FE_50%,#9D9BFF_77%,#C7A9FE_100%)] bg-clip-text text-transparent';

const freeFeatures = [
  'Tworzenie i edycja CV bez limitu',
  'Pobieranie CV w PDF',
  'Do 3 CV na koncie',
  'Bez karty płatniczej',
];

const trialFeatures = [
  'Ocena jakości CV: wynik 0–100 i konkretne poprawki',
  'Dopasowanie CV do wybranej oferty pracy',
  'Do 25 CV na koncie',
  'Rekomendacje ścieżek kariery i analizy rynku pracy',
];

const steps = [
  {
    title: 'Załóż konto',
    text: 'Wystarczy imię, e-mail i hasło. Bez karty płatniczej.',
  },
  {
    title: 'Wypełnij kreator',
    text: 'Doświadczenie, edukacja, umiejętności – sekcja po sekcji, z podglądem gotowego CV.',
  },
  {
    title: 'Pobierz PDF',
    text: `CV gotowe do wysłania. Chcesz sprawdzić, jak wypada? Włącz ${DEFAULT_TRIAL_DAYS}-dniowy okres próbny Premium.`,
  },
];

const faq = [
  {
    question: 'Czy kreator CV jest naprawdę darmowy?',
    answer:
      'Tak. Na darmowym koncie tworzysz, edytujesz i pobierasz CV w PDF bez opłat i bez limitu czasu. Możesz mieć do 3 CV.',
  },
  {
    question: 'Czy muszę podać kartę?',
    answer: `Nie. Do założenia konta i korzystania z kreatora karta nie jest potrzebna. Kartę podajesz dopiero wtedy, gdy sam zdecydujesz się włączyć ${DEFAULT_TRIAL_DAYS}-dniowy okres próbny Premium.`,
  },
  {
    question: 'Co jest w okresie próbnym Premium?',
    answer:
      'Ocena jakości CV z wynikiem i listą poprawek, dopasowanie CV do konkretnej oferty pracy, rekomendacje ścieżek kariery i analizy rynku pracy.',
  },
  {
    question: 'Ile kosztuje Premium po okresie próbnym?',
    answer: `${TRIAL_TERMS} Subskrypcja odnawia się automatycznie co miesiąc. Pierwsza opłata pobierana jest w dniu zakończenia okresu próbnego.`,
  },
  {
    question: 'Jak anulować?',
    answer:
      'W ustawieniach płatności na koncie, w każdej chwili. Jeśli anulujesz przed końcem okresu próbnego, nie zapłacisz nic.',
  },
];

export const metadata: Metadata = {
  ...buildMarketingMetadata({
    path: '/start',
    title: 'Kreator CV za darmo – załóż konto bez karty',
    description: `Stwórz CV w kreatorze Vocare i pobierz PDF za darmo, bez karty płatniczej. Ocenę i dopasowanie CV do ofert sprawdzisz w ${DEFAULT_TRIAL_DAYS}-dniowym okresie próbnym.`,
    ogAlt: 'Kreator CV za darmo - Vocare',
  }),
  // Campaign page for paid traffic: kept out of search results so it doesn't compete with
  // /resume-creator, and left out of the sitemap
  robots: { index: false, follow: true },
};

function FeatureList({ items }: { items: string[] }) {
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-3 text-[15px] font-light text-[#F1F4FF]/85">
          <Check size={18} className="mt-0.5 shrink-0 text-[#9D9BFF]" aria-hidden />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export default function StartLandingPage() {
  return (
    <div className="font-poppins min-h-screen w-full overflow-x-hidden bg-[#0F1013] text-[#F1F4FF]">
      <SkipToContent />
      <CampaignHeader />

      <main id="main-content" tabIndex={-1} className="scroll-mt-24">
        {/* Hero */}
        <section className="mx-auto grid w-full max-w-6xl items-center gap-10 px-5 pt-10 pb-16 sm:px-8 sm:pt-14 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:gap-14 xl:pt-20 xl:pb-24">
          <div className="flex flex-col items-center text-center xl:items-start xl:text-left">
            <span className="mb-4 py-1 text-[12px] font-light text-[#F1F4FF]/70">
              Darmowe konto bez karty
            </span>
            <h1 className="text-[36px] leading-[1.1] font-light sm:text-[48px] xl:text-[56px]">
              Kreator CV <span className={`font-normal ${GRADIENT_TEXT}`}>za darmo</span>
            </h1>
            <p className="mt-5 max-w-xl text-[15px] leading-relaxed font-light text-[#F1F4FF]/65 sm:text-[17px]">
              Stwórz profesjonalne CV w kilka minut i pobierz je w PDF – bez opłat. Ocenę jakości i
              dopasowanie CV do ofert pracy sprawdzisz w {DEFAULT_TRIAL_DAYS}-dniowym okresie
              próbnym.
            </p>
            <SignUpCta position="hero" align="start" className="mt-8" />
          </div>

          <figure className="w-full">
            <div className="w-full rounded-[24px] bg-gradient-to-br from-white/15 via-white/5 to-transparent p-px">
              {/* 1548x1000 source; matching ratio so nothing is cropped */}
              <div className="relative aspect-[1548/1000] w-full overflow-hidden rounded-[23px] bg-[#F4F3F8]">
                <video
                  src={CV_CREATOR_VIDEO}
                  poster={CV_CREATOR_POSTER}
                  controls
                  muted
                  playsInline
                  preload="none"
                  aria-label="Animacja: CV dopasowane do oferty pracy i jego ocena w Vocare"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
            {/* The video shows job matching and the CV score, both paid: say so next to it */}
            <figcaption className="mt-3 text-center text-[12px] font-light text-[#F1F4FF]/75 xl:text-left">
              Na nagraniu: dopasowanie CV do oferty i ocena CV – w {DEFAULT_TRIAL_DAYS}-dniowym
              okresie próbnym Premium.
            </figcaption>
          </figure>
        </section>

        {/* What is free and what is in the trial */}
        <section className="mx-auto w-full max-w-6xl px-5 pb-16 sm:px-8 xl:pb-24">
          <h2 className="mb-8 text-center text-[26px] leading-tight font-light sm:text-[34px]">
            Co dostajesz
          </h2>
          {/* Same card design as on /pricing: grey frame for the free plan, the gradient frame
              of the most popular plan for Premium */}
          <div className="grid items-start gap-5 md:grid-cols-2">
            <article
              aria-labelledby="start-free-title"
              className="flex h-full flex-col overflow-hidden rounded-[28px] bg-[#2A2D38] p-[4px]"
            >
              <div className="px-5 py-4 sm:px-6">
                <h3
                  id="start-free-title"
                  className="text-lg font-medium text-gray-100 xl:text-[20px]"
                >
                  Darmowe konto
                </h3>
              </div>
              <div className="relative flex flex-1 flex-col rounded-[23px] bg-[#12151E] px-5 py-6 sm:px-6 sm:py-7">
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-0 rounded-[inherit] bg-linear-to-br from-white/5 to-transparent"
                />
                <div className="relative">
                  <p className="font-grotesk flex flex-wrap items-baseline gap-x-2 text-white">
                    <span className="text-4xl font-bold tracking-tight">
                      0 <span className="text-xl font-semibold">zł</span>
                    </span>
                    <span className="text-base text-gray-300">/ na zawsze</span>
                  </p>
                  <div className="mt-6">
                    <FeatureList items={freeFeatures} />
                  </div>
                </div>
              </div>
            </article>

            <article
              aria-labelledby="start-premium-title"
              className="flex h-full flex-col overflow-hidden rounded-[28px] bg-[linear-gradient(90deg,#9296FD_0%,#8491FE_50%,#C7A9FE_100%)] p-[3px]"
            >
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-5 py-4 sm:px-6">
                <h3
                  id="start-premium-title"
                  className="text-lg font-medium text-[#15162B] xl:text-[20px]"
                >
                  Premium
                </h3>
                <span className="rounded-full bg-[#15162B]/10 px-3 py-1.5 text-xs font-semibold text-[#15162B]">
                  {DEFAULT_TRIAL_DAYS} dni za 0 zł
                </span>
              </div>
              <div className="relative flex flex-1 flex-col rounded-[25px] bg-[#12151E] px-5 py-6 sm:px-6 sm:py-7">
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-0 rounded-[inherit] bg-linear-to-br from-white/5 to-transparent"
                />
                <div className="relative">
                  <p className="font-grotesk flex flex-wrap items-baseline gap-x-2 text-white">
                    <span className="text-4xl font-bold tracking-tight">
                      0 <span className="text-xl font-semibold">zł</span>
                    </span>
                    <span className="text-base text-gray-300">przez {DEFAULT_TRIAL_DAYS} dni</span>
                  </p>
                  <p className="mt-4 text-sm leading-relaxed font-semibold text-[#B5B8FF]">
                    Potem {PREMIUM_PRICE} zł/mies. Anulujesz w każdej chwili.
                  </p>
                  <div className="mt-6">
                    <FeatureList items={trialFeatures} />
                  </div>
                  <p className="mt-6 text-[13px] leading-relaxed font-light text-[#F1F4FF]/50">
                    Okres próbny włączasz w aplikacji, kiedy zechcesz – wtedy podajesz kartę. Do
                    tego momentu korzystasz z darmowego konta.
                  </p>
                </div>
              </div>
            </article>
          </div>
        </section>

        {/* How it works */}
        <section className="mx-auto w-full max-w-6xl px-5 pb-16 sm:px-8 xl:pb-24">
          <h2 className="mb-8 text-center text-[26px] leading-tight font-light sm:text-[34px]">
            CV gotowe w 3 krokach
          </h2>
          <ol className="grid gap-5 md:grid-cols-3">
            {steps.map((step, index) => (
              <li key={step.title} className="rounded-3xl border border-white/10 bg-[#16161A] p-6">
                <span className={`text-[32px] leading-none ${GRADIENT_TEXT}`}>{index + 1}</span>
                <h3 className="mt-4 text-[18px] font-normal">{step.title}</h3>
                <p className="mt-2 text-[14px] leading-relaxed font-light text-[#F1F4FF]/60">
                  {step.text}
                </p>
              </li>
            ))}
          </ol>
          <SignUpCta position="steps" className="mt-10" />
        </section>

        {/* FAQ */}
        <section className="mx-auto w-full max-w-3xl px-5 pb-16 sm:px-8 xl:pb-24">
          <h2 className="mb-8 text-center text-[26px] leading-tight font-light sm:text-[34px]">
            Najczęstsze pytania
          </h2>
          <div className="divide-y divide-white/10 rounded-3xl border border-white/10 bg-[#16161A]">
            {faq.map((item) => (
              <details key={item.question} className="group px-6 py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[16px] font-normal [&::-webkit-details-marker]:hidden">
                  {item.question}
                  <span
                    className="text-[22px] leading-none text-[#9D9BFF] transition-transform group-open:rotate-45"
                    aria-hidden
                  >
                    +
                  </span>
                </summary>
                <p className="mt-3 text-[14px] leading-relaxed font-light text-[#F1F4FF]/65">
                  {item.answer}
                </p>
              </details>
            ))}
          </div>
        </section>

        {/* Final CTA */}
        <section className="mx-auto w-full max-w-6xl px-5 pb-16 sm:px-8">
          <div className="flex flex-col items-center rounded-3xl bg-[#16161A] px-6 py-12 text-center sm:py-16">
            <h2 className="max-w-xl text-[26px] leading-tight font-light sm:text-[34px]">
              Twoje CV może być gotowe <span className={GRADIENT_TEXT}>jeszcze dziś</span>
            </h2>
            <SignUpCta
              position="final"
              className="mt-8"
              microcopy={`Konto za darmo, bez karty. Premium: ${TRIAL_TERMS}, anulujesz w każdej chwili.`}
            />
          </div>
        </section>
      </main>

      <CampaignFooter />
    </div>
  );
}
