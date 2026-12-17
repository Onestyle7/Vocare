import type { Metadata } from 'next';
import Link from 'next/link';

import { ReadError, ReadState } from '@/components/SupportComponents/ReadState';
import { getMatchedCvOfferQuery } from '@/features/assistant/dal/queries';
import { TOOL_DESTINATIONS } from '@/features/auth/tool-destination';
import { forceLoginRedirect } from '@/features/auth/utils/login-redirect';
import ResumeDashboard from '@/features/resume/components/resumeDashboard';
import { getCvLimitsQuery, getUserCvsQuery } from '@/features/resume/dal/queries';
import { canRetainRead } from '@/lib/types/result';

export const metadata: Metadata = { title: { absolute: 'Twoje CV · Vocare' } };

type PageProps = {
  searchParams: Promise<{ create?: string; offerId?: string | string[] }>;
};

export default async function ResumeListPage({ searchParams }: PageProps) {
  const { create, offerId } = await searchParams;
  const fromOffer = create === '1' && offerId !== undefined;
  const [[cvsError, cvs], [limitsError, limits], [offerError, offer]] = await Promise.all([
    getUserCvsQuery(),
    getCvLimitsQuery(),
    fromOffer
      ? getMatchedCvOfferQuery(typeof offerId === 'string' ? offerId : '')
      : ([null, null] as const),
  ]);
  if ([cvsError, limitsError, offerError].some((error) => error?.type === 'Unauthorized')) {
    await forceLoginRedirect();
  }

  return (
    <ReadState
      failed={!!cvsError || !cvs}
      retain={cvsError ? canRetainRead(cvsError) : !!cvs?.length}
      title="Nie udało się wczytać listy CV"
      description="Odśwież listę, aby sprawdzić swoje dokumenty."
    >
      {cvs && (
        <div className="font-poppins space-y-4 p-4">
          {offerError?.type === 'OfferUnavailable' ? (
            <section role="status" className="bg-card relative z-10 rounded-2xl border p-5">
              <h2 className="font-semibold">Ta oferta nie jest już dostępna</h2>
              <p className="text-muted-foreground my-2 text-sm">
                Ogłoszenie wygasło lub nie ma go już w Twoich dopasowaniach. Twoje CV są nadal
                dostępne.
              </p>
              <Link
                className="inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4"
                href={TOOL_DESTINATIONS['/assistant']}
              >
                Wróć do ofert pracy
              </Link>
            </section>
          ) : offerError ? (
            <ReadError
              className="relative z-10"
              title="Nie udało się wczytać oferty"
              description="Ponów pobieranie ogłoszenia. Twoje dokumenty są dostępne poniżej."
            />
          ) : null}
          <ResumeDashboard
            key={offer?.id}
            initialCvs={cvs}
            initialLimits={limits}
            autoOpenCreateDialog={create === '1' && !offerError}
            initialOffer={offer}
          />
        </div>
      )}
    </ReadState>
  );
}
