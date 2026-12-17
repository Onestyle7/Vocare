// @vitest-environment node
import { afterEach, expect, it, vi } from 'vitest';

import { Logger } from '../logger';
import { ApiClient } from './api-client';

vi.mock('server-only', () => ({}));
vi.mock('next/headers', () => ({
  cookies: async () => new Map(),
  headers: async () => new Headers(),
}));
vi.mock('../env/server', () => ({
  default: { API_BASE_URL: 'http://example.test/api', INTERNAL_API_KEY: 'test' },
}));
vi.mock('../logger', () => ({ Logger: { debug: vi.fn(), error: vi.fn() } }));

afterEach(() => {
  vi.unstubAllGlobals();
});

it('treats a 204 patch as saved even when it has a JSON content type', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(
      new Response(null, {
        status: 204,
        headers: { 'Content-Type': 'application/json' },
      })
    )
  );
  const api = new ApiClient({ baseUrl: 'http://example.test/api/Roadmap' });
  const result = await api.patch<void>('/plan/notes', { upsert: [], delete: [] });
  expect(result.isOk()).toBe(true);
  if (result.isOk()) expect(result.value.data).toBeUndefined();
});

it('keeps recovery credentials and API payloads out of logs even on failure', async () => {
  const secret = 'private-reset-token';
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValueOnce(
        Response.json({ errorCode: 'INVALID_RESET_TOKEN', message: secret }, { status: 422 })
      )
      .mockResolvedValueOnce(Response.json({ token: secret }))
  );
  const api = new ApiClient({ baseUrl: 'http://example.test/api/auth' });
  await api.get('/validate-reset-token?token=' + secret + '&email=private@example.com');
  await api.post('/reset-password', { token: secret, newPassword: 'private-password' });
  const logged = JSON.stringify([
    vi.mocked(Logger.debug).mock.calls,
    vi.mocked(Logger.error).mock.calls,
  ]);
  expect(logged).toContain('/validate-reset-token');
  expect(logged).toContain('422');
  expect(logged).not.toMatch(/private-|private@|Authorization|INTERNAL_API_KEY/i);
});
