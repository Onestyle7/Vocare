// @vitest-environment node

import { describe, expect, it } from 'vitest';

import { withCampaignParams } from '../utils/campaignLink';

const SIGN_UP = '/sign-up?callbackUrl=%2Fdashboard%2Fresume';

describe('withCampaignParams', () => {
  it('should keep the link unchanged when the page has no query', () => {
    expect(withCampaignParams(SIGN_UP, '')).toBe(SIGN_UP);
  });

  it('should forward utm parameters and the ad click ids', () => {
    const result = withCampaignParams(
      SIGN_UP,
      '?utm_source=facebook&utm_medium=paid_social&utm_campaign=cv_trial&fbclid=abc&ttclid=t1'
    );
    const params = new URL(result, 'https://vocare.pl').searchParams;

    expect(params.get('callbackUrl')).toBe('/dashboard/resume');
    expect(params.get('utm_source')).toBe('facebook');
    expect(params.get('utm_medium')).toBe('paid_social');
    expect(params.get('utm_campaign')).toBe('cv_trial');
    expect(params.get('fbclid')).toBe('abc');
    expect(params.get('ttclid')).toBe('t1');
  });

  it('should drop parameters that are not campaign parameters', () => {
    const result = withCampaignParams('/sign-up', '?callbackUrl=https://evil.example&ref=x');
    expect(result).toBe('/sign-up');
  });

  it('should not override the link own parameters', () => {
    const result = withCampaignParams('/sign-up?utm_source=landing', '?utm_source=facebook');
    expect(result).toBe('/sign-up?utm_source=landing');
  });
});
