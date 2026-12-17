import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { ReadState } from '@/components/SupportComponents/ReadState';
import { forceLoginRedirect } from '@/features/auth/utils/login-redirect';
import CVCreator from '@/features/resume/components/ResumeComponent';
import { getCvDetailsQuery, getCvLimitsQuery } from '@/features/resume/dal/queries';
import { canRetainRead } from '@/lib/types/result';

export const metadata: Metadata = {
  title: { absolute: 'Kreator CV · Vocare' },
  robots: {
    index: false,
    follow: false,
  },
};

interface ResumeDetailPageProps {
  params: Promise<{ resumeId: string }>;
}

export default async function ResumeDetailPage({ params }: ResumeDetailPageProps) {
  const { resumeId } = await params;

  if (!resumeId) {
    notFound();
  }

  const [[error, cv], [limitsError, limits]] = await Promise.all([
    getCvDetailsQuery(resumeId),
    getCvLimitsQuery(),
  ]);

  if (error?.type === 'Unauthorized' || limitsError?.type === 'Unauthorized') {
    await forceLoginRedirect();
  }

  if (error?.type === 'NotFound') {
    notFound();
  }

  return (
    <main>
      <ReadState
        key={resumeId}
        failed={!!error || !cv}
        retain={!error || canRetainRead(error)}
        title="Nie udało się wczytać CV"
        description="Nie możemy teraz otworzyć tego dokumentu. Spróbuj wczytać go ponownie."
      >
        {cv && (
          <div className="font-poppins relative z-10">
            <CVCreator key={cv.id} initialCv={cv} initialLimits={limitsError ? null : limits} />
          </div>
        )}
      </ReadState>
    </main>
  );
}
