import type { Metadata } from 'next';

import Header from '@/components/SectionsComponents/Header';
import { JsonLd } from '@/components/seo/JsonLd';
import { PromoBar } from '@/features/marketing/components/PromoSticky';
import { buildMarketingMetadata } from '@/features/marketing/utils/metadata';
import { buildPageBreadcrumbJsonLd } from '@/features/marketing/utils/structuredData';
import SalaryCalculator from '@/features/salary-calculator/components/SalaryCalculator';
import SalaryCalculatorGuide from '@/features/salary-calculator/components/SalaryCalculatorGuide';

import Footer from '../assistant/components/Footer';

export const metadata: Metadata = buildMarketingMetadata({
  path: '/salary-calculator',
  title: 'Kalkulator wynagrodzeń brutto netto 2026',
  description:
    'Porównaj, ile dostaniesz na rękę na umowie o pracę, zleceniu, umowie o dzieło i B2B (ryczałt, liniowy, skala). Składki ZUS, zdrowotna, PIT i koszt pracodawcy w 2026 roku.',
  ogAlt: 'Kalkulator wynagrodzeń brutto netto - Vocare',
});

export default function SalaryCalculatorPage() {
  return (
    <main className="w-full overflow-x-hidden">
      <JsonLd data={buildPageBreadcrumbJsonLd('Kalkulator wynagrodzeń', '/salary-calculator')} />
      <Header />

      <section className="relative -mt-21 px-4 pt-30 pb-12 md:pb-20">
        <div className="mx-auto flex w-full max-w-5xl flex-col items-center">
          {/* Poppins, light with a regular accent word: same type as the home hero. */}
          <h1 className="font-poppins text-color text-center text-3xl leading-[1.15] font-light md:text-[3rem] xl:leading-[1.1]">
            Kalkulator <span className="font-normal">wynagrodzeń</span>
          </h1>
          <p className="font-poppins mt-4 max-w-2xl text-center font-light text-gray-300 sm:text-lg">
            Sprawdź, ile zostanie Ci na rękę przy różnych formach zatrudnienia i ile kosztujesz
            pracodawcę.
          </p>

          <SalaryCalculator className="mt-10" />
        </div>
      </section>

      <SalaryCalculatorGuide />

      <Footer />
      {/* The calculator answers above the fold, so the short scroll and delay let the
          promo show once the visitor has seen a result. */}
      <PromoBar variant="salary" scrollThreshold={200} delayMs={8000} />
    </main>
  );
}
