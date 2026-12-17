import type { Metadata } from 'next';
import Image from 'next/image';
import React from 'react';

import { SafeSpline } from '@/components/SupportComponents/SafeSpline';
import { RegistrationEmailProvider } from '@/features/auth/components/RegistrationEmailProvider';

import { logo } from '../../features/marketing/constants';

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

const Layout = ({ children }: { children: React.ReactNode }) => {
  return (
    <div className="font-korbin flex min-h-screen flex-col pb-[var(--cookie-banner-height,0px)]">
      <div className="flex flex-1 flex-row p-2">
        <section className="hidden w-1/2 items-center justify-center rounded-3xl bg-[#0f1014] p-10 lg:flex xl:w-2/5 dark:bg-neutral-300">
          <div className="flex max-h-200 max-w-107.5 flex-col justify-center space-y-12">
            <Image src={logo} alt="vocare" width={256} height={256} className="dark:invert" />

            <div className="font-grotesk space-y-5 text-[#F3F3F3] dark:text-[#101014]">
              <p className="h1">Znajdź swoją ścieżkę</p>
              <p className="body-1">learn more • earn more • grow more</p>
            </div>
            <div
              aria-hidden="true"
              className="main-font-color relative flex h-96.25 flex-row px-10 motion-reduce:hidden lg:w-full"
            >
              <SafeSpline
                mediaQuery="(min-width: 64rem) and (prefers-reduced-motion: no-preference)"
                scene="https://prod.spline.design/mZBrYNcnoESGlTUG/scene.splinecode"
                className="flex items-center justify-center"
              />
            </div>
          </div>
        </section>

        <main className="flex min-w-0 flex-1 flex-col items-center bg-neutral-100 p-4 py-7 lg:justify-center lg:p-10 dark:bg-[#0f1014]">
          <div className="mb-7 lg:hidden">
            <Image
              src={logo}
              alt="vocare"
              width={256}
              height={256}
              className="neutral-300 invert dark:invert-0"
            />
          </div>
          <RegistrationEmailProvider>{children}</RegistrationEmailProvider>
        </main>
      </div>
      <div
        aria-hidden="true"
        className="text-muted-foreground border-t py-2 text-center text-2xl font-bold tracking-tight select-none sm:text-4xl"
      >
        Vocare
      </div>
    </div>
  );
};

export default Layout;
