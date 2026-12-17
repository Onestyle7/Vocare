import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useResumeDashboardActions } from '../hooks/useResumeDashboardActions';

const mocks = vi.hoisted(() => ({
  checkMatchedCvOfferCommand: vi.fn(),
  getCvDetailsCommand: vi.fn(),
  GenerateCvFromProfileCommand: vi.fn(),
  createCvCommand: vi.fn(),
  tailorCvCommand: vi.fn(),
  deleteCvCommand: vi.fn(),
  updateCvCommand: vi.fn(),
  push: vi.fn(),
  refresh: vi.fn(),
}));
vi.mock('next/navigation', () => ({ useRouter: () => mocks }));
vi.mock('@/features/assistant/dal/commands', () => mocks);
vi.mock('../dal/commands', () => mocks);
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const request = {
  offerId: '1c98a2c2-df61-46f2-bcce-a240d584cd2d',
  sourceCvId: 'original',
  targetPosition: 'Analityk',
  jobDescription: 'SQL',
};
const cvData = { skills: ['SQL'] };
const generate = async () => {
  const { result } = renderHook(useResumeDashboardActions);
  return await act(() => result.current.handleGenerateResume(request));
};

beforeEach(() => {
  mocks.checkMatchedCvOfferCommand.mockResolvedValue([null, true]);
  mocks.getCvDetailsCommand.mockResolvedValue([null, { id: 'original', cvData }]);
  mocks.createCvCommand.mockResolvedValue([null, { id: 'copy' }]);
  mocks.tailorCvCommand.mockResolvedValue([null, { id: 'copy' }]);
});
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

describe('Creating a CV from a match', () => {
  it('only tailors the new document and opens it after success', async () => {
    expect(await generate()).toBe('success');
    expect(mocks.checkMatchedCvOfferCommand).toHaveBeenCalledWith(request.offerId);
    expect(mocks.getCvDetailsCommand).toHaveBeenCalledWith('original');
    expect(mocks.createCvCommand).toHaveBeenCalledWith({
      name: 'Analityk',
      targetPosition: 'Analityk',
      initialData: cvData,
      createFromProfile: false,
    });
    expect(mocks.tailorCvCommand).toHaveBeenCalledWith({
      cvId: 'copy',
      jobDescription: 'Stanowisko Analityk\n\nSQL',
    });
    expect(mocks.updateCvCommand).not.toHaveBeenCalled();
    expect(mocks.deleteCvCommand).not.toHaveBeenCalled();
    expect(mocks.GenerateCvFromProfileCommand).not.toHaveBeenCalled();
    expect(mocks.push).toHaveBeenCalledWith('/resume/copy');
  });

  it.each([
    ['OfferUnavailable', 'offer-unavailable'],
    ['Unauthorized', 'offer-check-failed'],
    ['GenericApiError', 'offer-check-failed'],
  ])('stops before reading or writing a CV on %s', async (type, status) => {
    mocks.checkMatchedCvOfferCommand.mockResolvedValue([{ type }, null]);
    expect(await generate()).toBe(status);
    expect(mocks.getCvDetailsCommand).not.toHaveBeenCalled();
    expect(mocks.createCvCommand).not.toHaveBeenCalled();
    expect(mocks.tailorCvCommand).not.toHaveBeenCalled();
    expect(mocks.GenerateCvFromProfileCommand).not.toHaveBeenCalled();
  });

  it('stops if the selected document cannot be confirmed', async () => {
    mocks.getCvDetailsCommand.mockResolvedValue([null, { id: 'other', cvData }]);
    expect(await generate()).toBe('source-unavailable');
    expect(mocks.createCvCommand).not.toHaveBeenCalled();
    expect(mocks.GenerateCvFromProfileCommand).not.toHaveBeenCalled();
  });

  it('only removes the failed copy if the balance has changed', async () => {
    mocks.tailorCvCommand.mockResolvedValue([{ type: 'InsufficientTokens' }, null]);
    mocks.deleteCvCommand.mockResolvedValue([null, true]);
    expect(await generate()).toBe('insufficient-tokens');
    expect(mocks.deleteCvCommand.mock.calls).toEqual([['copy']]);
    expect(mocks.push).not.toHaveBeenCalled();
  });
});
