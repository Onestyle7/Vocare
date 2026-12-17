'use client';

import { createContext, type ReactNode, type RefObject, useContext, useRef } from 'react';

// Shared only across the client-side transition from registration to sign-in.
// The destination consumes it once. Nothing goes into the URL or browser storage.
const RegistrationEmail = createContext<RefObject<string | null> | null>(null);

export function RegistrationEmailProvider({ children }: { children: ReactNode }) {
  const email = useRef<string | null>(null);
  return <RegistrationEmail.Provider value={email}>{children}</RegistrationEmail.Provider>;
}

export const useRegistrationEmail = () => useContext(RegistrationEmail);
