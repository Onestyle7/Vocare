import type { Metadata } from 'next';
import { cookies } from 'next/headers';

import SkipToContent from '@/components/SupportComponents/SkipToContent';
import { SidebarProvider } from '@/components/ui/sidebar';
import { forceLoginRedirect } from '@/features/auth/utils/login-redirect';
import { DashboardIntentProvider } from '@/features/dashboard/components/DashboardActions';
import DashboardHeader from '@/features/dashboard/header/components/dashboard-header';
import DashboardSidebar from '@/features/dashboard/sidebar/components/dashboard-sidebar';
import { ProfileProvider } from '@/features/profile/components/ProfileProvider';
import { getUserProfileQuery } from '@/features/profile/dal/queries';
import { getUserFromCookie } from '@/lib/utils/get-user-from-cookie';

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

export default async function DashboardLayoutPage({ children }: { children: React.ReactNode }) {
  const [userProfileError, userProfileData] = await getUserProfileQuery();

  if (userProfileError?.type === 'Unauthorized') await forceLoginRedirect();

  const account = getUserFromCookie(await cookies());
  return (
    <div className="h-screen w-screen overflow-x-hidden overflow-y-auto">
      <SkipToContent />
      <ProfileProvider
        key={account}
        profile={userProfileData}
        profileUnavailable={!!userProfileError}
      >
        <SidebarProvider>
          <DashboardSidebar />
          <div className="flex min-w-0 flex-1 flex-col">
            <DashboardHeader userProfileData={userProfileData} />
            <main
              id="main-content"
              tabIndex={-1}
              className="min-w-0 flex-1 scroll-mt-(--header-h-sm) overflow-x-hidden lg:scroll-mt-(--header-h-lg)"
            >
              <DashboardIntentProvider>{children}</DashboardIntentProvider>
            </main>
          </div>
        </SidebarProvider>
      </ProfileProvider>
    </div>
  );
}
