import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getNavigationSession } from '../dal/navigation';

const session = vi.hoisted(() => ({ get: vi.fn(), pending: vi.fn() }));
vi.mock('next/headers', () => ({ cookies: async () => ({ get: session.get }) }));
vi.mock('@/features/legal/dal/queries', () => ({ getPendingLegalDocuments: session.pending }));

describe('public navigation session', () => {
  beforeEach(() => vi.resetAllMocks());
  it('avoids a backend call when a visitor has no token', async () => {
    expect(await getNavigationSession()).toEqual([null, false]);
    expect(session.pending).not.toHaveBeenCalled();
  });
  it('returns only a boolean when a signed-in user still needs to accept documents', async () => {
    session.get.mockReturnValue({ value: 'private' });
    session.pending.mockResolvedValue([null, [{ id: 'pending-document' }]]);
    expect(await getNavigationSession()).toEqual([null, true]);
  });
  it('handles an expired token independently of the session marker', async () => {
    session.get.mockReturnValue({ value: 'expired' });
    session.pending.mockResolvedValue([{ type: 'Unauthorized' }, null]);
    expect(await getNavigationSession()).toEqual([null, false]);
  });
  it('does not disclose service errors or sign a user out during an outage', async () => {
    session.get.mockReturnValue({ value: 'private' });
    session.pending.mockResolvedValue([
      { type: 'GenericApiError', message: 'internal data' },
      null,
    ]);
    const [error, active] = await getNavigationSession();
    expect(active).toBeNull();
    expect(error?.type).toBe('GenericApiError');
    expect(error?.message).not.toContain('internal data');
  });
});
