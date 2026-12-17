// @vitest-environment node

import { notFound } from 'next/navigation';
import type { ReactElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { forceLoginRedirect } from '@/features/auth/utils/login-redirect';
import type { CvDetailsDto } from '@/lib/types/cv';

const queryMocks = vi.hoisted(() => ({
  getCvDetailsQuery: vi.fn(),
  getCvLimitsQuery: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  notFound: vi.fn(),
}));

vi.mock('@/features/auth/utils/login-redirect', () => ({
  forceLoginRedirect: vi.fn(),
}));

vi.mock('@/features/resume/components/ResumeComponent', () => ({
  default: () => null,
}));

vi.mock('@/features/resume/dal/queries', () => queryMocks);

import ResumeDetailPage from './page';

const cv: CvDetailsDto = {
  id: 'cv-123',
  name: 'CV',
  cvData: {
    work: [],
    education: [],
    certificates: [],
    projects: [],
    social: [],
    skills: [],
    languages: [],
    hobbies: [],
  },
  isDefault: false,
  createdAt: '2026-08-14T10:00:00Z',
  lastModifiedAt: '2026-08-14T10:00:00Z',
  version: 1,
};

const getChild = (element: ReactElement) =>
  (element as ReactElement<{ children: ReactElement }>).props.children;

const getReadState = (page: ReactElement) => {
  expect(page.type).toBe('main');
  return getChild(page);
};

const getCreatorElement = (page: ReactElement) => getChild(getChild(getReadState(page)));

beforeEach(() => {
  vi.clearAllMocks();
  queryMocks.getCvDetailsQuery.mockReset();
  queryMocks.getCvLimitsQuery.mockReset();
  queryMocks.getCvLimitsQuery.mockResolvedValue([
    null,
    { canCreateNew: true, currentCount: 1, maxLimit: 5 },
  ]);
});

describe('ResumeDetailPage', () => {
  it('only treats a confirmed missing document as a 404', async () => {
    queryMocks.getCvDetailsQuery.mockResolvedValue([{ type: 'NotFound' }, null]);
    await ResumeDetailPage({ params: Promise.resolve({ resumeId: cv.id }) });
    expect(notFound).toHaveBeenCalledOnce();
  });

  it('offers retry after an outage without mounting an empty editor', async () => {
    queryMocks.getCvDetailsQuery.mockResolvedValue([
      { type: 'GenericApiError', details: { status: 503 } },
      null,
    ]);
    const page = await ResumeDetailPage({ params: Promise.resolve({ resumeId: cv.id }) });
    expect(notFound).not.toHaveBeenCalled();
    expect(getReadState(page).props).toMatchObject({ failed: true, retain: true, children: null });
  });

  it('returns to login if the limits request discovers an expired session', async () => {
    queryMocks.getCvDetailsQuery.mockResolvedValue([null, cv]);
    queryMocks.getCvLimitsQuery.mockResolvedValue([{ type: 'Unauthorized' }, null]);
    await ResumeDetailPage({ params: Promise.resolve({ resumeId: cv.id }) });
    expect(forceLoginRedirect).toHaveBeenCalledOnce();
  });

  it('keeps a stable editor key when autosave increments the CV version', async () => {
    queryMocks.getCvDetailsQuery
      .mockResolvedValueOnce([null, cv])
      .mockResolvedValueOnce([null, { ...cv, version: 2 }]);

    const firstRender = await ResumeDetailPage({
      params: Promise.resolve({ resumeId: cv.id }),
    });
    const secondRender = await ResumeDetailPage({
      params: Promise.resolve({ resumeId: cv.id }),
    });

    expect(getCreatorElement(firstRender).key).toBe(cv.id);
    expect(getCreatorElement(secondRender).key).toBe(cv.id);
  });
});
