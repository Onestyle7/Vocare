import { beforeEach, describe, expect, it, vi } from 'vitest';

import { rememberLandingCampaignParams } from './campaign-params';
import {
  ADS_CONSENT_KEY,
  COOKIE_CONSENT_KEY,
  getAdsConsent,
  getAnalyticsConsent,
  hasTrackingConsent,
  updateAdsConsent,
  updateAnalyticsConsent,
} from './consent';

const PATYK_IG = '?utm_source=instagram&utm_medium=organic_social&utm_campaign=patyk';

// The visitor arrived from a tagged link and moved to another page before deciding on cookies
const arriveFromCampaignAndNavigate = () => {
  rememberLandingCampaignParams(PATYK_IG);
  window.history.replaceState(null, '', '/pricing');
};

const clearCookie = (name: string) => {
  document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`;
};

const installPixels = () => {
  window.ttq = { grantConsent: vi.fn(), revokeConsent: vi.fn(), track: vi.fn() };
  window.loadTikTokPixel = vi.fn();
  window.fbq = vi.fn();
  window.loadMetaPixel = vi.fn();
};

const installGoogleAnalytics = () => {
  window.loadGoogleAnalytics = vi.fn();
  window.disableGoogleAnalytics = vi.fn();
};

describe('consent utils', () => {
  beforeEach(() => {
    clearCookie(COOKIE_CONSENT_KEY);
    clearCookie(ADS_CONSENT_KEY);
    delete window.loadGoogleAnalytics;
    delete window.disableGoogleAnalytics;
    delete window.ttq;
    delete window.loadTikTokPixel;
    delete window.fbq;
    delete window.loadMetaPixel;
    rememberLandingCampaignParams('');
    window.history.replaceState(null, '', '/');
  });

  describe('getAnalyticsConsent', () => {
    it('should return false when consent cookie is missing', () => {
      expect(getAnalyticsConsent()).toBe(false);
    });

    it('should return true when consent cookie is granted', () => {
      document.cookie = `${COOKIE_CONSENT_KEY}=granted`;
      expect(getAnalyticsConsent()).toBe(true);
    });

    it('should return false when consent cookie is denied', () => {
      document.cookie = `${COOKIE_CONSENT_KEY}=denied`;
      expect(getAnalyticsConsent()).toBe(false);
    });
  });

  describe('updateAnalyticsConsent', () => {
    it.each(['granted', true] as const)(
      'should save the choice and load Google Analytics when consent is %s',
      (consent) => {
        installGoogleAnalytics();

        updateAnalyticsConsent(consent);

        expect(document.cookie).toContain(`${COOKIE_CONSENT_KEY}=granted`);
        expect(window.loadGoogleAnalytics).toHaveBeenCalledOnce();
        expect(window.disableGoogleAnalytics).not.toHaveBeenCalled();
      }
    );

    it.each(['denied', false] as const)(
      'should save the choice and stop Google Analytics without loading it when consent is %s',
      (consent) => {
        installGoogleAnalytics();

        updateAnalyticsConsent(consent);

        expect(document.cookie).toContain(`${COOKIE_CONSENT_KEY}=denied`);
        expect(window.disableGoogleAnalytics).toHaveBeenCalledOnce();
        expect(window.loadGoogleAnalytics).not.toHaveBeenCalled();
      }
    );

    it('should not throw when Google Analytics is not installed', () => {
      expect(() => updateAnalyticsConsent('granted')).not.toThrow();
      expect(() => updateAnalyticsConsent('denied')).not.toThrow();
    });

    it('should restore the landing campaign before Google Analytics loads', () => {
      let searchSeenByAnalytics = '';
      installGoogleAnalytics();
      vi.mocked(window.loadGoogleAnalytics!).mockImplementation(() => {
        searchSeenByAnalytics = window.location.search;
      });
      arriveFromCampaignAndNavigate();

      updateAnalyticsConsent('granted');

      expect(window.location.pathname).toBe('/pricing');
      expect(searchSeenByAnalytics).toBe(PATYK_IG);
    });

    it('should not change the address when a tool already runs on the page', () => {
      // The pixels started at page load, from a consent given on an earlier visit
      document.cookie = `${ADS_CONSENT_KEY}=granted`;
      installGoogleAnalytics();
      arriveFromCampaignAndNavigate();

      updateAnalyticsConsent('granted');

      expect(window.location.search).toBe('');
    });

    it('should not change the address when consent is refused', () => {
      installGoogleAnalytics();
      arriveFromCampaignAndNavigate();

      updateAnalyticsConsent('denied');

      expect(window.location.search).toBe('');
    });

    it('should leave the advertising choice and pixels untouched', () => {
      installPixels();

      updateAnalyticsConsent('granted');

      expect(document.cookie).not.toContain(`${ADS_CONSENT_KEY}=`);
      expect(window.ttq?.grantConsent).not.toHaveBeenCalled();
      expect(window.loadTikTokPixel).not.toHaveBeenCalled();
      expect(window.fbq).not.toHaveBeenCalled();
      expect(window.loadMetaPixel).not.toHaveBeenCalled();
    });
  });

  describe('hasTrackingConsent', () => {
    it.each([
      // Either tool alone is enough, e.g. a Google sign-up after refusing only the ad pixels
      ['granted', 'denied', true],
      ['denied', 'granted', true],
      [undefined, 'granted', true],
      // No decision yet is not consent, so our measurement helpers may not be stored
      [undefined, undefined, false],
      ['denied', undefined, false],
      [null, null, false],
      ['denied', 'denied', false],
    ])('analytics %s, ads %s → %s', (analytics, ads, expected) => {
      expect(hasTrackingConsent(analytics, ads)).toBe(expected);
    });
  });

  describe('getAdsConsent', () => {
    it('should return false when only analytics consent is granted', () => {
      document.cookie = `${COOKIE_CONSENT_KEY}=granted`;
      expect(getAdsConsent()).toBe(false);
    });

    it('should return true when advertising consent is granted', () => {
      document.cookie = `${ADS_CONSENT_KEY}=granted`;
      expect(getAdsConsent()).toBe(true);
    });
  });

  describe('updateAdsConsent', () => {
    it('should save the choice and start both pixels when consent is granted', () => {
      installPixels();

      updateAdsConsent(true);

      expect(document.cookie).toContain(`${ADS_CONSENT_KEY}=granted`);
      expect(window.ttq?.grantConsent).toHaveBeenCalledOnce();
      expect(window.loadTikTokPixel).toHaveBeenCalledOnce();
      expect(window.fbq).toHaveBeenCalledWith('consent', 'grant');
      expect(window.loadMetaPixel).toHaveBeenCalledOnce();
    });

    it('should save the choice and stop both pixels without loading them when consent is denied', () => {
      installPixels();

      updateAdsConsent('denied');

      expect(document.cookie).toContain(`${ADS_CONSENT_KEY}=denied`);
      expect(window.ttq?.revokeConsent).toHaveBeenCalledOnce();
      expect(window.fbq).toHaveBeenCalledWith('consent', 'revoke');
      expect(window.loadTikTokPixel).not.toHaveBeenCalled();
      expect(window.loadMetaPixel).not.toHaveBeenCalled();
    });

    it('should leave the analytics choice and Google Analytics untouched', () => {
      installGoogleAnalytics();

      updateAdsConsent('granted');

      expect(document.cookie).not.toContain(`${COOKIE_CONSENT_KEY}=`);
      expect(window.loadGoogleAnalytics).not.toHaveBeenCalled();
      expect(window.disableGoogleAnalytics).not.toHaveBeenCalled();
    });

    it('should not throw when the pixels are not installed', () => {
      expect(() => updateAdsConsent('denied')).not.toThrow();
    });

    it('should restore the landing campaign before the pixels load when analytics was refused', () => {
      let searchSeenByMeta = '';
      installPixels();
      vi.mocked(window.loadMetaPixel!).mockImplementation(() => {
        searchSeenByMeta = window.location.search;
      });
      arriveFromCampaignAndNavigate();

      updateAnalyticsConsent('denied');
      updateAdsConsent('granted');

      expect(searchSeenByMeta).toBe(PATYK_IG);
    });
  });
});
