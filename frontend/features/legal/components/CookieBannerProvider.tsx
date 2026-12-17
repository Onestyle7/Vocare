'use client';

import { createContext, type ReactNode, useContext, useLayoutEffect, useState } from 'react';

import { CookieBanner } from '@/components/SupportComponents/CookieBanner';

const BannerDeferral = createContext<((deferred: boolean) => void) | null>(null);

export function CookieBannerProvider({ children }: { children: ReactNode }) {
  const [deferred, setDeferred] = useState(false);
  return (
    <BannerDeferral.Provider value={setDeferred}>
      {children}
      <CookieBanner deferred={deferred} />
    </BannerDeferral.Provider>
  );
}

// The mandatory dialog is portalled outside the app layout. Remove the
// optional choice from both the page and the tab order before the next paint.
export function useDeferCookieBanner(when: boolean) {
  const setDeferred = useContext(BannerDeferral);
  useLayoutEffect(() => {
    if (!when || !setDeferred) return;
    setDeferred(true);
    return () => setDeferred(false);
  }, [setDeferred, when]);
}
