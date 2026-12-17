import { ChevronRight } from 'lucide-react';
import Image from 'next/image';

import Header from '@/components/SectionsComponents/Header';
import Button from '@/components/ui/assistant-button';
import { TOOL_DESTINATIONS } from '@/features/auth/tool-destination';
import { ToolHighlights } from '@/features/marketing/components/ToolHighlights';
import {
  expand_icon,
  resume_hero_img_1,
  resume_hero_img_2,
  resume_hero_img_3,
} from '@/features/marketing/constants';

const expandIconSize = {
  width: 14,
  height: 14,
};

const heroCards = [
  {
    src: resume_hero_img_1,
    alt: 'Pokrycie z ofertą',
    className: 'top-[2%] left-[10%] lg:top-[8%] lg:left-0',
    priority: true,
    z: 'z-10',
  },
  {
    src: resume_hero_img_2,
    alt: 'Analiza wymagań i dopasowywanie',
    className: 'top-[35%] right-[4%] lg:top-[37%] lg:right-0',
    priority: false,
    z: 'z-10',
  },
  {
    src: resume_hero_img_3,
    alt: 'Dopasowane umiejętności',
    className: 'top-[68%] left-[14%] lg:bottom-[0%] lg:left-[14%]',
    priority: false,
    z: 'z-20',
  },
];

const Hero = () => {
  return (
    <div className="font-poppins flex flex-col bg-[#0F1013] p-3 text-[#F1F4FF] sm:p-5">
      <div className="relative mx-auto flex min-h-[calc(100svh-1.5rem)] w-full max-w-none flex-col overflow-hidden rounded-3xl bg-[#16161A] sm:min-h-[calc(100svh-2.5rem)] lg:min-h-0 xl:min-h-[calc(100svh-2.5rem)] 2xl:min-h-[calc(55svh-2.5rem)] 2xl:max-w-7xl">
        <Header darkSurface />

        <div className="relative mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 pt-10 pb-6 sm:px-8 sm:pt-12 sm:pb-8 md:px-12 lg:px-16 lg:pt-[clamp(3rem,10svh,7rem)] lg:pb-12 2xl:pt-20">
          <div className="relative z-10 flex flex-col items-center gap-6 sm:gap-10 lg:flex-1 lg:flex-row lg:items-start lg:gap-10">
            <div className="flex w-full max-w-142.75 flex-col items-center text-center lg:flex-1 lg:items-start lg:self-stretch lg:text-left">
              <h1
                id="main-content"
                tabIndex={-1}
                className="w-full scroll-mt-24 text-[28px] leading-[1.15] font-light text-[#F1F4FF] sm:text-[36px] lg:text-[38px] lg:leading-[1.1] xl:text-[48px]"
              >
                <span className="opacity-[0.79]">Dopasuj CV </span> <br />
                <span className="bg-[linear-gradient(180deg,#9296FD_0%,#8491FE_50%,#9D9BFF_77%,#C7A9FE_100%)] bg-clip-text font-normal text-transparent">
                  do oferty pracy
                </span>
              </h1>

              <p className="mt-5 w-full max-w-124.5 text-[14px] leading-normal font-light text-[#F1F4FF] opacity-[0.70] sm:mt-6 sm:text-[15px] lg:mt-7 lg:text-[16px] lg:leading-[1.45]">
                Wklej treść ogłoszenia i sprawdź, które wymagania widać w Twoim CV. Przejrzyj
                propozycje AI, popraw opis doświadczenia i pobierz dokument w PDF.
              </p>

              <div className="mt-7 flex w-full flex-wrap items-center justify-center gap-3 sm:mt-8 lg:mt-10 lg:justify-start lg:gap-4">
                <Button
                  href={TOOL_DESTINATIONS['/resume-creator']}
                  variant="primary"
                  size="sm"
                  icon={<ChevronRight size={18} />}
                  iconPosition="right"
                  className="lg:h-13 lg:px-6 lg:text-[15px]"
                >
                  Utwórz CV
                </Button>

                <Button
                  href="/"
                  variant="secondary"
                  size="sm"
                  icon={
                    <Image
                      src={expand_icon}
                      alt="expand"
                      fill
                      className="pointer-events-none object-contain"
                    />
                  }
                  iconPosition="left"
                  iconWrapperClassName="relative"
                  iconWrapperStyle={{
                    width: expandIconSize.width,
                    height: expandIconSize.height,
                  }}
                  className="lg:h-13 lg:px-6 lg:text-[15px]"
                >
                  <span className="bg-[linear-gradient(180deg,#9296FD_0%,#8491FE_50%,#9D9BFF_77%,#C7A9FE_100%)] bg-clip-text text-transparent">
                    Sprawdź pozostałe
                  </span>
                </Button>
              </div>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-[#b8bac8]">
                Wystarczy bezpłatne konto. Edycja i pobieranie PDF są darmowe.
              </p>

              <ToolHighlights tool="resume" />
            </div>
          </div>

          <div
            aria-hidden
            className="pointer-events-none relative z-10 mx-auto mt-8 aspect-[5/4] w-full max-w-[480px] sm:mt-10 sm:max-w-[560px] lg:absolute lg:top-0 lg:right-8 lg:bottom-24 lg:z-0 lg:mx-0 lg:mt-0 lg:aspect-auto lg:h-auto lg:w-[46%] lg:max-w-[640px] xl:right-12"
          >
            {heroCards.map((card) => (
              <div
                key={card.alt}
                className={`absolute aspect-[414/214] w-[46%] max-w-[280px] lg:w-[58%] lg:max-w-[290px] lg:max-xl:w-[48%] lg:max-xl:max-w-[225px] xl:w-[58%] xl:max-w-[290px] ${card.z} ${card.className} `}
              >
                <Image
                  src={card.src}
                  alt={card.alt}
                  fill
                  priority={card.priority}
                  sizes="(max-width: 1024px) 56vw, 290px"
                  className="object-contain"
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Hero;
