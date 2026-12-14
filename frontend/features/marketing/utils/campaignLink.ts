/**
 * Query parameters that identify where a paid visit came from. The pixels and GA4 read them from
 * the page address only once they are loaded, which happens after cookie consent. A visitor who
 * accepts cookies only on the sign-up page would otherwise reach it without them and the
 * registration would not be attributed to the ad.
 */
const CAMPAIGN_PARAM_PATTERN = /^(utm_[a-z_]+|fbclid|ttclid|gclid)$/;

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
