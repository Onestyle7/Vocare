import { CAMPAIGN_PARAM_PATTERN } from '@/lib/utils/campaign-params';

/*
 * The pixels and GA4 read the campaign from the page address only once they are loaded, which
 * happens after cookie consent. A visitor who accepts cookies only on the sign-up page would
 * otherwise reach it without the campaign and the registration would not be attributed to the ad.
 * restoreLandingCampaignParams (lib/utils/campaign-params.ts) covers client-side navigation; the
 * link still matters when the sign-up page is opened in a new tab, where the page memory is empty.
 */

/**
 * Appends the campaign parameters of the current page to an internal link, keeping the link's own
 * parameters. Values are copied as they are; anything else from the current address is dropped.
 */
export function withCampaignParams(href: string, currentSearch: string): string {
  const source = new URLSearchParams(currentSearch);
  const [path, ownQuery = ''] = href.split('?');
  const target = new URLSearchParams(ownQuery);

  source.forEach((value, key) => {
    if (CAMPAIGN_PARAM_PATTERN.test(key) && value && !target.has(key)) {
      target.append(key, value);
    }
  });

  const query = target.toString();
  return query ? `${path}?${query}` : path;
}
