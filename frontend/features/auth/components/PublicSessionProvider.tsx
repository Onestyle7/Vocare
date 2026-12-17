'use client';

import { usePathname } from 'next/navigation';
import { type ReactNode, useEffect, useState } from 'react';

import { usesPublicNavigation } from '@/features/marketing/navigation';

import { getNavigationSession } from '../dal/navigation';
import { AuthProvider } from './AuthProvider';

// Keep the public pages statically renderable, with no identity in their HTML.
export function PublicSessionProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [authenticated, setAuthenticated] = useState(false);

  useEffect(() => {
    if (!usesPublicNavigation(pathname)) {
      setAuthenticated(false);
      return;
    }
    let current = true;
    let pending = false;
    const refresh = async () => {
      if (pending || document.visibilityState === 'hidden') return;
      pending = true;
      try {
        const [error, active] = await getNavigationSession();
        if (current && !error) setAuthenticated(active);
      } catch {
        // Keep the last navigation during a temporary connectivity failure.
      } finally {
        pending = false;
      }
    };
    void refresh();
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('pageshow', refresh);
    return () => {
      current = false;
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('pageshow', refresh);
    };
  }, [pathname]);

  return <AuthProvider isAuthenticated={authenticated}>{children}</AuthProvider>;
}
