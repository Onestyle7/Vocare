import { beforeEach, describe, expect, it } from 'vitest';

import {
  pickCampaignParams,
  rememberLandingCampaignParams,
  restoreLandingCampaignParams,
} from './campaign-params';

const PATYK_IG = '?utm_source=instagram&utm_medium=organic_social&utm_campaign=patyk';

// Client-side navigation: the address changes without a page load
const navigateTo = (path: string) => window.history.replaceState(null, '', path);

describe('campaign params', () => {
  beforeEach(() => {
    rememberLandingCampaignParams('');
    navigateTo('/');
  });

  describe('pickCampaignParams', () => {
    it('should keep utm tags and ad click ids, and drop everything else', () => {
      expect(
        pickCampaignParams('?utm_source=tiktok&callbackUrl=%2Fdashboard&ttclid=t1&utm_term=&ref=x')
      ).toEqual([
        ['utm_source', 'tiktok'],
        ['ttclid', 't1'],
      ]);
    });
  });

  describe('restoreLandingCampaignParams', () => {
    it('should bring the landing campaign back after the visitor moved to another page', () => {
      rememberLandingCampaignParams(PATYK_IG);
      navigateTo('/sign-up?callbackUrl=%2Fdashboard#form');

      restoreLandingCampaignParams();

      const params = new URLSearchParams(window.location.search);
      expect(window.location.pathname).toBe('/sign-up');
      expect(window.location.hash).toBe('#form');
      expect(params.get('callbackUrl')).toBe('/dashboard');
      expect(params.get('utm_source')).toBe('instagram');
      expect(params.get('utm_medium')).toBe('organic_social');
      expect(params.get('utm_campaign')).toBe('patyk');
    });

    it('should leave an address that has a campaign of its own', () => {
      rememberLandingCampaignParams(PATYK_IG);
      navigateTo('/sign-up?utm_source=landing');

      restoreLandingCampaignParams();

      expect(window.location.search).toBe('?utm_source=landing');
    });

    it('should not touch the address when the visitor arrived without a campaign', () => {
      rememberLandingCampaignParams('?callbackUrl=%2Fdashboard');
      navigateTo('/pricing');

      restoreLandingCampaignParams();

      expect(window.location.search).toBe('');
    });

    it('should not duplicate the campaign when the visitor is still on the landing address', () => {
      rememberLandingCampaignParams(PATYK_IG);
      navigateTo(`/${PATYK_IG}`);

      restoreLandingCampaignParams();

      expect(window.location.search).toBe(PATYK_IG);
    });
  });
});
