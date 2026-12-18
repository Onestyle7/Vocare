/**
 * Query parameters that identify where a visit came from: UTM tags and the ad click ids.
 */
export const CAMPAIGN_PARAM_PATTERN = /^(utm_[a-z_]+|fbclid|ttclid|gclid)$/;

/** The campaign parameters of a query string, in their order; anything else is dropped. */
export function pickCampaignParams(search: string): [string, string][] {
  return [...new URLSearchParams(search)].filter(
    ([key, value]) => CAMPAIGN_PARAM_PATTERN.test(key) && value
  );
}

/**
 * GA4 and the pixels load only after cookie consent and then read the campaign from the current
 * address. A visitor who arrives from a tagged link (e.g. vocare.pl/patykig) and moves to another
 * page before deciding would be counted as direct traffic, because client-side navigation drops
 * the query string. So the campaign of the address the visitor arrived with is kept here, in the
 * page's memory only: nothing is written to the device, and nothing is sent before the consent.
 */
let landingCampaignParams: [string, string][] = [];

/**
 * Keeps the campaign of the address the page was loaded with. Called once per page load by the
 * cookie banner, which sits in the root layout and so is mounted before any client-side navigation.
 */
export function rememberLandingCampaignParams(search: string): void {
  landingCampaignParams = pickCampaignParams(search);
}

/**
 * Puts the remembered campaign back into the address, without a reload, if the current address
 * has none of its own. Call it right before the first tracking tool loads, so that tool records
 * the visit's real source. An address with its own campaign parameters is left as it is.
 */
export function restoreLandingCampaignParams(): void {
  if (landingCampaignParams.length === 0) return;

  const url = new URL(window.location.href);
  if (pickCampaignParams(url.search).length > 0) return;

  for (const [key, value] of landingCampaignParams) {
    url.searchParams.append(key, value);
  }
  // Next.js syncs the native history methods with its router (useSearchParams sees the change)
  window.history.replaceState(null, '', url);
}
