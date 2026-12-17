'use server';

import { cookies } from 'next/headers';

import { getPendingLegalDocuments } from '@/features/legal/dal/queries';
import { actionErr, actionOk } from '@/lib/types/result';

// A navigation hint only. The protected layout still enforces the full consent flow.
export async function getNavigationSession() {
  if (!(await cookies()).get('token')?.value) return actionOk(false);
  // This authenticated read also works while consents are pending. Keep all
  // document data and authentication cookies on the server.
  const [error] = await getPendingLegalDocuments();
  if (error?.type === 'Unauthorized') return actionOk(false);
  if (error)
    return actionErr({ type: 'GenericApiError', message: 'Nie udało się sprawdzić sesji.' });
  return actionOk(true);
}
