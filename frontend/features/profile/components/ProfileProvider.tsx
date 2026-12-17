'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';

import { UserProfile } from '@/lib/types/profile';

import type { CreateProfileFormType } from '../profileSchema';

type ProfileDraft = { step: number; values: CreateProfileFormType };
const DraftContext = createContext<{
  draft: ProfileDraft | null;
  setDraft: (draft: ProfileDraft | null) => void;
}>({ draft: null, setDraft: () => {} });
export const useProfileDraft = () => useContext(DraftContext);

// Keep contact and financial data in the current dashboard session's memory only.
function ProfileDraftProvider({ children }: { children: React.ReactNode }) {
  const [draft, setDraft] = useState<ProfileDraft | null>(null);
  const hasDraft = !!draft;
  useEffect(() => {
    if (!hasDraft) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = true;
    };
    const confirmExit = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey ||
        !(event.target instanceof Element)
      )
        return;
      const link = event.target.closest('a[href]');
      if (
        !(link instanceof HTMLAnchorElement) ||
        link.target === '_blank' ||
        link.hasAttribute('download')
      )
        return;
      if (link.origin !== location.origin || /^\/dashboard(?:\/|$)/.test(link.pathname)) return;
      if (!window.confirm('Wyjście z panelu usunie szkic profilu. Wyjść bez zapisywania?')) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener('beforeunload', warn);
    document.addEventListener('click', confirmExit, true);
    return () => {
      window.removeEventListener('beforeunload', warn);
      document.removeEventListener('click', confirmExit, true);
    };
  }, [hasDraft]);
  return <DraftContext.Provider value={{ draft, setDraft }}>{children}</DraftContext.Provider>;
}

export interface ProfileContextType {
  profile: UserProfile | null;
  isProfileEmpty: boolean;
  profileUnavailable: boolean;
}

const ProfileContext = createContext<ProfileContextType>({
  profile: null,
  isProfileEmpty: true,
  profileUnavailable: false,
});

export const ProfileProvider = ({
  children,
  profile,
  profileUnavailable = false,
}: {
  children: React.ReactNode;
  profileUnavailable?: boolean;
  profile: UserProfile | null;
}) => {
  return (
    <ProfileContext.Provider
      value={{ profile, isProfileEmpty: !profile && !profileUnavailable, profileUnavailable }}
    >
      <ProfileDraftProvider>{children}</ProfileDraftProvider>
    </ProfileContext.Provider>
  );
};

export const useProfileContext = () => useContext(ProfileContext);
