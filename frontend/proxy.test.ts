// @vitest-environment node

import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';

import { parseResetPasswordLink, RESET_PASSWORD_COOKIE } from '@/features/auth/reset-password-link';
import {
  safeCallbackPath,
  SESSION_EXPIRED_REASON,
  SESSION_MARKER,
  SESSION_MARKER_COOKIE,
} from '@/features/auth/session-marker';

import { proxy } from './proxy';

const offerId = '1c98a2c2-df61-46f2-bcce-a240d584cd2d';
const offerPath = `/dashboard/resume?create=1&offerId=${offerId}`;

function requestWithCookies(url: string, cookies: Record<string, string> = {}) {
  const cookie = Object.entries(cookies)
    .map(([name, value]) => `${name}=${value}`)
    .join('; ');
  return new NextRequest(url, cookie ? { headers: { cookie } } : undefined);
}

describe('proxy – restricted pages without a token', () => {
  it('sends a first-time visitor to sign-up, without a "session expired" message', async () => {
    const response = await proxy(requestWithCookies('https://vocare.pl/dashboard'));
    const location = new URL(response.headers.get('location') ?? '');

    expect(response.status).toBe(307);
    expect(location.pathname).toBe('/sign-up');
    expect(location.searchParams.get('callbackUrl')).toBe('/dashboard');
    expect(location.searchParams.has('reason')).toBe(false);
  });

  it('tells a user whose session expired to sign in again', async () => {
    const response = await proxy(
      requestWithCookies('https://vocare.pl/dashboard/resume', {
        [SESSION_MARKER_COOKIE]: SESSION_MARKER.active,
      })
    );
    const location = new URL(response.headers.get('location') ?? '');

    expect(location.pathname).toBe('/sign-in');
    expect(location.searchParams.get('callbackUrl')).toBe('/dashboard/resume');
    expect(location.searchParams.get('reason')).toBe(SESSION_EXPIRED_REASON);
  });

  it('sends a user who signed out to sign in, without an error message', async () => {
    const response = await proxy(
      requestWithCookies('https://vocare.pl/dashboard', {
        [SESSION_MARKER_COOKIE]: SESSION_MARKER.signedOut,
      })
    );
    const location = new URL(response.headers.get('location') ?? '');

    expect(location.pathname).toBe('/sign-in');
    expect(location.searchParams.has('reason')).toBe(false);
  });

  it('treats an unknown marker value as a first-time visitor', async () => {
    const response = await proxy(
      requestWithCookies('https://vocare.pl/dashboard', { [SESSION_MARKER_COOKIE]: 'x' })
    );

    expect(new URL(response.headers.get('location') ?? '').pathname).toBe('/sign-up');
  });

  it.each([
    [`${offerPath}&description=private&autoGenerate=1`, offerPath],
    [`${offerPath}&offerId=${offerId}`, '/dashboard/resume?create=1'],
    ['/dashboard/resume?create=1&offerId=invalid', '/dashboard/resume?create=1'],
    [`/dashboard/resume?offerId=${offerId}`, '/dashboard/resume'],
    [
      '/dashboard/profile/payments?success=true&session_id=cs_test_test&amount=0',
      '/dashboard/profile/payments?success=true&session_id=cs_test_test',
    ],
    [
      '/dashboard/profile/payments?success=true&session_id=invalid',
      '/dashboard/profile/payments?success=true',
    ],
    ['/dashboard/resume?create=1&autoGenerate=1&utm_source=test', '/dashboard/resume?create=1'],
    ['/dashboard/resume?create=0', '/dashboard/resume'],
    ['/dashboard/assistant?autoGenerate=1', '/dashboard/assistant'],
    ['/dashboard/market-analysis', '/dashboard/market-analysis'],
    ['/dashboard/roadmap', '/dashboard/roadmap'],
  ])('keeps only the intended action for %s across sign-up and sign-in', async (path, target) => {
    for (const marker of [undefined, SESSION_MARKER.active, SESSION_MARKER.signedOut]) {
      const response = await proxy(
        requestWithCookies(
          'https://vocare.pl' + path,
          marker ? { [SESSION_MARKER_COOKIE]: marker } : {}
        )
      );
      const destination = new URL(response.headers.get('location') ?? '');
      expect(destination.pathname).toBe(marker ? '/sign-in' : '/sign-up');
      expect(destination.searchParams.get('callbackUrl')).toBe(target);
    }
  });

  it.each([
    ['/dashboard/resume?create=1', '/dashboard/resume?create=1'],
    ['/api/auth/logout', '/dashboard'],
    ['//other.example/dashboard', '/dashboard'],
  ])('resolves %s for an existing session without another login', async (callback, expected) => {
    const response = await proxy(
      requestWithCookies('https://vocare.pl/sign-in?callbackUrl=' + encodeURIComponent(callback), {
        token: 'abc',
        userId: '1',
      })
    );
    expect(response.headers.get('location')).toBe('https://vocare.pl' + expected);
  });

  it('lets a signed-in user through', async () => {
    const response = await proxy(
      requestWithCookies('https://vocare.pl/dashboard', { token: 'abc', userId: '1' })
    );

    expect(response.headers.get('location')).toBeNull();
  });

  it('leaves public marketing pages alone', async () => {
    const response = await proxy(requestWithCookies('https://vocare.pl/resume-creator'));

    expect(response.headers.get('location')).toBeNull();
  });
});

describe('safeCallbackPath', () => {
  it.each([
    [`${offerPath}&cvId=private&description=private#extra`, offerPath],
    [`${offerPath}&offerId=invalid`, '/dashboard/resume?create=1'],
    ['/dashboard', '/dashboard'],
    ['/dashboard/resume?x=1', '/dashboard/resume?x=1'],
    ['/dashboard/assistant?autoGenerate=1&reason=expired', '/dashboard/assistant'],
    ['/dashboard/../api/auth', undefined],
    ['/dashboard-other', undefined],
    ['/sign-in', undefined],
    ['/resume/cv-123', '/resume/cv-123'],
    ['/roadmap/abc', '/roadmap/abc'],
    ['/pricing', '/pricing'],
    [
      '/pricing?plan=premium&period=quarterly&priceId=bad&trial=99',
      '/pricing?plan=premium&period=quarterly',
    ],
    ['/pricing?plan=tokens&amount=0', '/pricing?plan=tokens'],
    ['/pricing?plan=premium&period=monthly&period=quarterly', '/pricing'],
    ['/\n/bad:port', undefined],
    ['https://evil.example', undefined],
    ['//evil.example', undefined],
    ['/\\evil.example', undefined],
    ['', undefined],
    [undefined, undefined],
  ])('%s → %s', (input, expected) => {
    expect(safeCallbackPath(input)).toBe(expected);
  });
});

// ASP.NET Identity tokens contain characters that need encoding in both URLs and cookies
const TOKEN = 'CfDJ8+Ab/cd==';
const EMAIL = 'jan.kowalski+test@example.com';
const RESET_LINK = `https://vocare.pl/reset-password?token=${encodeURIComponent(TOKEN)}&email=${encodeURIComponent(EMAIL)}`;

describe('proxy – password reset link', () => {
  it('redirects to the bare path, so trackers never see the token or the email', async () => {
    const response = await proxy(new NextRequest(RESET_LINK));

    expect(response.status).toBe(307);
    expect(response.headers.get('location')).toBe('https://vocare.pl/reset-password');
  });

  it('hands the token and email to the page in an httpOnly cookie scoped to the reset page', async () => {
    const response = await proxy(new NextRequest(RESET_LINK));
    const cookie = response.cookies.get(RESET_PASSWORD_COOKIE);

    expect(cookie).toMatchObject({ httpOnly: true, sameSite: 'lax', path: '/reset-password' });
    expect(cookie?.maxAge).toBeGreaterThan(0);

    // What the browser sends back on the redirected request, as the page reads it
    const setCookie = response.headers.get('set-cookie') ?? '';
    const nextRequest = new NextRequest('https://vocare.pl/reset-password', {
      headers: { cookie: setCookie.split(';')[0] },
    });

    expect(parseResetPasswordLink(nextRequest.cookies.get(RESET_PASSWORD_COOKIE)?.value)).toEqual({
      token: TOKEN,
      email: EMAIL,
    });
  });

  it('clears a cookie left by an earlier link when the link is incomplete', async () => {
    const response = await proxy(new NextRequest('https://vocare.pl/reset-password?token=abc'));

    expect(response.headers.get('location')).toBe('https://vocare.pl/reset-password');
    expect(response.cookies.get(RESET_PASSWORD_COOKIE)).toMatchObject({
      value: '',
      maxAge: 0,
      path: '/reset-password',
    });
  });

  it('lets the bare reset page through', async () => {
    const response = await proxy(new NextRequest('https://vocare.pl/reset-password'));

    expect(response.headers.get('location')).toBeNull();
    expect(response.cookies.get(RESET_PASSWORD_COOKIE)).toBeUndefined();
  });

  it('does not touch a token parameter on other pages', async () => {
    const response = await proxy(new NextRequest('https://vocare.pl/sign-in?token=abc'));

    expect(response.headers.get('location')).toBeNull();
    expect(response.cookies.get(RESET_PASSWORD_COOKIE)).toBeUndefined();
  });
});
