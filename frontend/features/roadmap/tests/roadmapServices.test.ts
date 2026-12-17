import { err, ok } from 'neverthrow';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { generateRoadmapService, swapStepOrderService } from '../dal/services';

const apiMocks = vi.hoisted(() => ({
  patch: vi.fn(),
  post: vi.fn(),
}));

vi.mock('../dal/api', () => ({
  roadmapApiClient: {
    patch: apiMocks.patch,
    post: apiMocks.post,
  },
}));

const payload = {
  careerPathId: 'career-path-1',
  timeHorizonMonths: 9,
};

afterEach(() => {
  vi.clearAllMocks();
});

describe('generateRoadmapService', () => {
  it('keeps the accepted roadmapId contract returned by the backend', async () => {
    apiMocks.post.mockResolvedValue(
      ok({
        success: true,
        data: { roadmapId: 'roadmap-1', generationStatus: 'Pending' },
        status: 202,
        headers: new Headers(),
      })
    );

    const result = await generateRoadmapService(payload);

    expect(result.isOk()).toBe(true);
    if (result.isOk()) {
      expect(result.value).toEqual({ roadmapId: 'roadmap-1', generationStatus: 'Pending' });
    }
  });

  it.each([
    ['INSUFFICIENT_TOKENS', 'InsufficientTokens'],
    ['ROADMAP_LIMIT_REACHED', 'RoadmapLimitReached'],
    ['DUPLICATE_ROADMAP', 'DuplicateRoadmap'],
  ] as const)('maps %s to the typed %s error', async (errorCode, expectedType) => {
    apiMocks.post.mockResolvedValue(
      err({
        type: errorCode === 'DUPLICATE_ROADMAP' ? 'ConflictError' : 'UnprocessableEntityError',
        message: 'Request rejected',
        details: { errorCode },
      })
    );

    const result = await generateRoadmapService(payload);

    expect(result.isErr()).toBe(true);
    if (result.isErr()) {
      expect(result.error.type).toBe(expectedType);
    }
  });

  it('keeps an unknown backend failure generic', async () => {
    apiMocks.post.mockResolvedValue(
      err({
        type: 'InternalServerError',
        message: 'Unknown outcome',
      })
    );

    const result = await generateRoadmapService(payload);

    expect(result.isErr()).toBe(true);
    if (result.isErr()) {
      expect(result.error.type).toBe('GenericApiError');
    }
  });
});

describe('swapStepOrderService', () => {
  const change = {
    roadmapId: '10000000-0000-4000-8000-000000000001',
    earlierStepId: '10000000-0000-4000-8000-000000000002',
    laterStepId: '10000000-0000-4000-8000-000000000003',
  };
  it('does not send invalid IDs or a self swap', async () => {
    expect((await swapStepOrderService({ ...change, roadmapId: 'invalid' })).isErr()).toBe(true);
    expect(
      (await swapStepOrderService({ ...change, laterStepId: change.earlierStepId })).isErr()
    ).toBe(true);
    expect(apiMocks.patch).not.toHaveBeenCalled();
  });
  it('maps stale order conflicts and scopes the request to one roadmap', async () => {
    apiMocks.patch.mockResolvedValueOnce(err({ type: 'ConflictError' }));
    const { roadmapId, ...body } = change;
    const result = await swapStepOrderService(change);
    expect(apiMocks.patch).toHaveBeenCalledWith('../RoadmapSteps/' + roadmapId + '/order', body);
    expect(result.isErr() && result.error.type).toBe('InvalidOperation');
  });
});
