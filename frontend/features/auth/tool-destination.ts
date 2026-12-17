import { checkoutReturn, PAYMENTS_PATH } from '@/features/billing/checkoutReturn';

export const CV_LIST_PATH = '/dashboard/resume';
export const CREATE_CV_PATH = `${CV_LIST_PATH}?create=1`;

export const TOOL_DESTINATIONS = {
  '/resume-creator': CREATE_CV_PATH,
  '/assistant': '/dashboard/assistant',
  '/market-analysis': '/dashboard/market-analysis',
  '/roadmap': '/dashboard/roadmap',
} as const;

export function toolSignInHref(pathname: string) {
  const destination = Object.hasOwn(TOOL_DESTINATIONS, pathname)
    ? TOOL_DESTINATIONS[pathname as keyof typeof TOOL_DESTINATIONS]
    : undefined;
  return destination ? `/sign-in?callbackUrl=${encodeURIComponent(destination)}` : '/sign-in';
}

const offerIdPattern = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

export function isOfferId(value: unknown): value is string {
  return typeof value === 'string' && offerIdPattern.test(value);
}

export function createCvForOfferPath(offerId: string) {
  return isOfferId(offerId) ? `${CREATE_CV_PATH}&offerId=${offerId.toLowerCase()}` : CREATE_CV_PATH;
}

// Only known, non-billable actions and their identifiers cross the login boundary.
export function protectedDestination(pathname: string, search: URLSearchParams) {
  if (pathname === PAYMENTS_PATH) {
    const ids = search.getAll('session_id');
    const intent = checkoutReturn(
      search.getAll('success').length === 1 ? search.get('success') : null,
      ids.length === 1 ? ids[0] : null
    );
    if (!intent) return pathname;
    if (intent.kind === 'cancelled') return `${pathname}?success=false`;
    return `${pathname}?success=true${intent.kind === 'verify' ? `&session_id=${intent.sessionId}` : ''}`;
  }
  if (pathname !== CV_LIST_PATH || search.get('create') !== '1') return pathname;
  const ids = search.getAll('offerId');
  return ids.length === 1 ? createCvForOfferPath(ids[0]) : CREATE_CV_PATH;
}
