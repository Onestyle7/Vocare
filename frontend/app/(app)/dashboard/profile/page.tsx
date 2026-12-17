import type { Metadata } from 'next';

import { GridBackgroundDemo } from '@/features/market-analysis/components/GridBackgroundDemo';
import ProfileDetails from '@/features/profile/components/ProfileDetails';

export const metadata: Metadata = { title: { absolute: 'Twój profil · Vocare' } };

export default async function Page({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  const { edit } = await searchParams;
  return (
    <div>
      <GridBackgroundDemo />
      <ProfileDetails startEditing={edit === '1'} />
    </div>
  );
}
