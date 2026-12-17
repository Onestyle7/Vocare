// @vitest-environment node

import { err, ok } from 'neverthrow';
import { describe, expect, it, vi } from 'vitest';

import {
  getDetailedJobMatchesService,
  getLastRecommendationService,
} from '@/features/assistant/dal/services';
import { getLatestMarketAnalysisService } from '@/features/market-analysis/dal/services';
import { getUserProfileService } from '@/features/profile/dal/services';
import {
  getCvDetailsService,
  getCvLimitsService,
  getUserCvsService,
} from '@/features/resume/dal/services';

const get = vi.hoisted(() => vi.fn());
vi.mock('@/features/assistant/dal/api', () => ({
  aiApiClient: { get },
  jobOffersApiClient: { get },
}));
vi.mock('@/features/market-analysis/dal/api', () => ({ marketAnalysisApiClient: { get } }));
vi.mock('@/features/profile/dal/api', () => ({ profileApiClient: { get } }));
vi.mock('@/features/resume/dal/api', () => ({ cvApiClient: { get } }));

const document = {
  id: '1',
  name: 'CV',
  isDefault: false,
  createdAt: '2026-10-10',
  lastModifiedAt: '2026-11-11',
  version: 2,
  targetPosition: null,
  notes: null,
};
const reads = [
  ['CV list', getUserCvsService],
  ['CV limits', getCvLimitsService],
  ['CV details', () => getCvDetailsService('1')],
  ['recommendation', getLastRecommendationService],
  ['profile', getUserProfileService],
  ['market report', getLatestMarketAnalysisService],
] as const;

describe('Dashboard reads', () => {
  it.each(reads)(
    'keeps an outage distinct from missing data or session expiry for %s',
    async (_, read) => {
      get.mockResolvedValueOnce(err({ type: 'ServiceUnavailableError', details: { status: 503 } }));
      expect(await read()).toMatchObject({
        error: { type: 'GenericApiError', details: { status: 503 } },
      });
      get.mockResolvedValueOnce(err({ type: 'UnauthorizedError', details: { status: 401 } }));
      expect(await read()).toMatchObject({ error: { type: 'Unauthorized' } });
    }
  );

  it.each([
    ['CV list', getUserCvsService, 'CV_NOT_FOUND', 'NotFound'],
    ['CV details', () => getCvDetailsService('1'), 'CV_NOT_FOUND', 'NotFound'],
    ['profile', getUserProfileService, 'USER_PROFILE_NOT_FOUND', 'ProfileNotFound'],
    [
      'recommendation',
      getLastRecommendationService,
      'RECOMMENDATION_NOT_FOUND',
      'NoRecommendation',
    ],
    [
      'career paths',
      getLatestMarketAnalysisService,
      'MARKET_ANALYSIS_NOT_FOUND',
      'MissingCareerPaths',
    ],
  ] as const)('maps the API’s 404 for %s', async (_, read, errorCode, type) => {
    get.mockResolvedValueOnce(err({ type: 'NotFoundError', details: { status: 404, errorCode } }));
    expect(await read()).toMatchObject({ error: { type } });
  });

  it.each([
    ['profile', getUserProfileService],
    ['recommendation', getLastRecommendationService],
    ['market report', getLatestMarketAnalysisService],
  ] as const)('does not present an unknown 404 as an empty %s', async (_, read) => {
    get.mockResolvedValueOnce(err({ type: 'NotFoundError', details: { status: 404 } }));
    expect(await read()).toMatchObject({ error: { type: 'GenericApiError' } });
  });

  it('rejects invalid profiles and job matches before they reach the view', async () => {
    get.mockResolvedValueOnce(ok({ data: {} })).mockResolvedValueOnce(ok({ data: [{}] }));
    expect(await getUserProfileService()).toMatchObject({ error: { type: 'GenericApiError' } });
    expect(await getDetailedJobMatchesService()).toMatchObject({
      error: { type: 'GenericApiError' },
    });
  });

  it('only treats an empty array as a confirmed empty CV list', async () => {
    get
      .mockResolvedValueOnce(ok({ data: null }))
      .mockResolvedValueOnce(ok({ data: [] }))
      .mockResolvedValueOnce(ok({ data: [document] }));
    expect(await getUserCvsService()).toMatchObject({ error: { type: 'GenericApiError' } });
    expect(await getUserCvsService()).toMatchObject({ value: [] });
    expect(await getUserCvsService()).toMatchObject({
      value: [{ id: '1', notes: undefined, targetPosition: undefined }],
    });
  });

  it('rejects a missing CV or invalid collections and accepts older documents', async () => {
    for (const data of [null, document, { ...document, cvData: { work: 'broken' } }]) {
      get.mockResolvedValueOnce(ok({ data }));
      expect(await getCvDetailsService('1')).toMatchObject({ error: { type: 'GenericApiError' } });
    }
    get.mockResolvedValueOnce(
      ok({ data: { ...document, cvData: { basics: { firstName: 'Ala' } } } })
    );
    expect(await getCvDetailsService('1')).toMatchObject({
      value: { cvData: { basics: { firstName: 'Ala' }, work: [] } },
    });
  });

  it('never infers the plan from incomplete limits', async () => {
    get.mockResolvedValueOnce(ok({ data: { currentCount: 1 } }));
    expect(await getCvLimitsService()).toMatchObject({ error: { type: 'GenericApiError' } });
  });

  it('distinguishes no recommendation from an incomplete payload', async () => {
    get
      .mockResolvedValueOnce(ok({ data: null }))
      .mockResolvedValueOnce(ok({ data: { careerPaths: [] } }));
    expect(await getLastRecommendationService()).toMatchObject({
      error: { type: 'NoRecommendation' },
    });
    expect(await getLastRecommendationService()).toMatchObject({
      error: { type: 'GenericApiError' },
    });
  });

  it('accepts empty report sections only when the response has the expected shape', async () => {
    const empty = { industryStatistics: [], skillDemand: [], marketTrends: [] };
    for (const marketAnalysis of [null, empty]) {
      get.mockResolvedValueOnce(ok({ data: { marketAnalysis } }));
      expect(await getLatestMarketAnalysisService()).toMatchObject({
        error: { type: 'NoAnalysis' },
      });
    }
    get.mockResolvedValueOnce(ok({ data: { marketAnalysis: { skillDemand: [] } } }));
    expect(await getLatestMarketAnalysisService()).toMatchObject({
      error: { type: 'GenericApiError' },
    });
    const report = {
      ...empty,
      skillDemand: [{ skill: 'SQL', demandLevel: 'high', industry: 'IT' }],
    };
    get.mockResolvedValueOnce(ok({ data: { marketAnalysis: report } }));
    expect(await getLatestMarketAnalysisService()).toMatchObject({ value: report });
  });
});
