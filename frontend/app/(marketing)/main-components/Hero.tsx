'use client';

import { ChevronRight } from 'lucide-react';
import Image from 'next/image';

import Header from '@/components/SectionsComponents/Header';
import Button from '@/components/ui/assistant-button';
import { ToolHighlights } from '@/features/marketing/components/ToolHighlights';
import { dashboard_img_2, expand_icon } from '@/features/marketing/constants';

import { LightBeam } from './light-beam';

const expandIconSize = {
  width: 14,
  height: 14,
};

const Hero = () => {
  return (
    <div className="font-poppins flex flex-col bg-[#0F1013] p-3 text-[#F1F4FF] sm:p-5">
      <div className="relative mx-auto flex min-h-[calc(100svh-1.5rem)] w-full max-w-none flex-col overflow-hidden rounded-3xl bg-[#16161A] sm:min-h-[calc(100svh-2.5rem)] 2xl:min-h-[calc(55svh-2.5rem)] 2xl:max-w-7xl">
        <LightBeam />

        <Header darkSurface />

        <div className="relative flex w-full flex-1 flex-col justify-center px-4 py-6 sm:px-8 sm:py-8 md:px-12 xl:py-10 xl:pr-0 xl:pl-32.5 2xl:pl-17.5">
          <div className="relative z-10 grid w-full items-center gap-8 sm:gap-10 xl:grid-cols-[minmax(0,575px)_minmax(0,1fr)] xl:items-center xl:gap-8">
            <div className="mx-auto flex w-full max-w-142.75 flex-col items-center justify-center text-center xl:mx-0 xl:items-start xl:text-left">
              <h1
                id="main-content"
                tabIndex={-1}
                className="w-full scroll-mt-24 text-[28px] leading-[1.15] font-light text-[#F1F4FF] sm:text-[36px] lg:text-[42px] xl:text-[48px] xl:leading-[1.1]"
              >
                <span className="opacity-[0.79]">Wybierz kierunek kariery</span> <br />
                <span className="bg-[linear-gradient(180deg,#9296FD_0%,#8491FE_50%,#9D9BFF_77%,#C7A9FE_100%)] bg-clip-text font-normal text-transparent">
                  i przygotuj CV pod ofertę
                </span>
              </h1>

              <p className="mt-5 w-full max-w-124.5 text-[14px] leading-normal font-light text-[#F1F4FF] opacity-[0.70] sm:mt-6 sm:text-[15px] xl:mt-7 xl:text-[16px] xl:leading-[1.45]">
                Porównaj zawody, sprawdź potrzebne umiejętności i zaplanuj naukę. Skorzystaj z
                przykładu, żeby zobaczyć, jak wygląda taki plan.
              </p>

              <div className="mt-7 flex w-full flex-wrap items-center justify-center gap-3 sm:mt-8 xl:mt-10 xl:justify-start xl:gap-4">
                <Button
                  href="/dashboard"
                  variant="primary"
                  size="sm"
                  icon={<ChevronRight size={18} />}
                  iconPosition="right"
                  className="xl:h-13 xl:px-6 xl:text-[15px]"
                >
                  Wybierz pierwszy krok
                </Button>

                <Button
                  href="#product-showcase"
                  variant="secondary"
                  size="sm"
                  icon={
                    <Image
                      src={expand_icon}
                      alt=""
                      fill
                      className="pointer-events-none cursor-pointer object-contain"
                    />
                  }
                  iconPosition="left"
                  iconWrapperClassName="relative"
                  iconWrapperStyle={{
                    width: expandIconSize.width,
                    height: expandIconSize.height,
                  }}
                  className="cursor-pointer xl:h-13 xl:px-6 xl:text-[15px]"
                >
                  <span className="bg-[linear-gradient(180deg,#9296FD_0%,#8491FE_50%,#9D9BFF_77%,#C7A9FE_100%)] bg-clip-text text-transparent">
                    Zobacz przykład
                  </span>
                </Button>
              </div>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-[#b8bac8]">
                Załóż bezpłatne konto lub zaloguj się, aby przejść do pulpitu.
              </p>

              <ToolHighlights tool="home" />
            </div>

            {/* Visible from the first paint: this image is the LCP element, and the old GSAP
                fade-in kept it at opacity 0 until hydration. The slide-in is CSS now (globals.css). */}
            <div className="hero-dashboard-in relative flex w-[calc(100%+1rem)] justify-center sm:w-[calc(100%+2rem)] md:w-[calc(100%+3rem)] xl:w-full xl:min-w-0 xl:items-center xl:justify-end">
              <Image
                src={dashboard_img_2}
                alt="dashboard-img"
                width={689}
                height={595}
                priority
                fetchPriority="high"
                // Without `sizes` a 3x phone picked the 1920 px variant
                sizes="(min-width: 1280px) 589px, (min-width: 768px) 680px, 100vw"
                className="pointer-events-none h-auto w-full max-w-170 object-contain object-right xl:max-w-147.25"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Hero;
