import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import GenerateRecommendationFail from '@/features/assistant/components/GenerateRecommendationFail';
import { ProfileProvider } from '@/features/profile/components/ProfileProvider';

import DashboardActions, { DashboardIntentProvider } from '../components/DashboardActions';

const mocks = vi.hoisted(() => ({
  pathname: '/dashboard',
  push: vi.fn(),
  upload: vi.fn(),
  error: vi.fn(),
}));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mocks.push }),
  usePathname: () => mocks.pathname,
}));
vi.mock('@/features/profile/hooks/useProfileActions', () => ({
  useProfileActions: () => ({ handleCvImport: mocks.upload }),
}));
vi.mock('sonner', () => ({ toast: { error: mocks.error } }));

beforeEach(() => {
  mocks.pathname = '/dashboard';
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const latest = { id: 'abc', name: 'CV projektantki', lastModifiedAt: '2026-10-10T12:00:00Z' };

function view({
  hasCv = false,
  hasRecommendations = false,
  profileUnavailable = false,
  listFailed = false,
} = {}) {
  return (
    <ProfileProvider profile={null} profileUnavailable={profileUnavailable}>
      <DashboardIntentProvider>
        <DashboardActions
          latest={hasCv ? latest : null}
          hasRecommendations={hasRecommendations}
          listFailed={listFailed}
        />
      </DashboardIntentProvider>
    </ProfileProvider>
  );
}

describe('Dashboard actions', () => {
  it('lets a new user choose an empty CV or manual profile and shows the cost before AI', () => {
    render(view());
    expect(screen.getByRole('link', { name: 'Utwórz CV' }).getAttribute('href')).toBe(
      '/dashboard/resume?create=1'
    );
    expect(
      screen.getByRole('link', { name: 'Wybierz kierunek kariery' }).getAttribute('href')
    ).toBe('/dashboard/profile?edit=1');
    expect(screen.getByText(/60 tokenów/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Uzupełnij profil z CV' })).toBeTruthy();
  });

  it('prioritizes the last tool during dashboard navigation', () => {
    mocks.pathname = '/dashboard/market-analysis';
    const { rerender } = render(view());
    mocks.pathname = '/dashboard';
    rerender(view());
    expect(screen.getAllByRole('link')[0].textContent).toContain('Wybierz kierunek kariery');
    mocks.pathname = '/dashboard/resume';
    rerender(view());
    mocks.pathname = '/dashboard';
    rerender(view());
    expect(screen.getAllByRole('link')[0].textContent).toContain('Utwórz CV');
  });

  it('keeps CV and recommendations usable through a profile outage', () => {
    render(view({ hasCv: true, hasRecommendations: true, profileUnavailable: true }));
    expect(screen.getByRole('link', { name: 'Kontynuuj edycję CV' }).getAttribute('href')).toBe(
      '/resume/abc'
    );
    expect(screen.getByRole('link', { name: 'Zobacz rekomendacje' }).getAttribute('href')).toBe(
      '/dashboard/assistant'
    );
    expect(screen.getByText('Nie udało się wczytać profilu')).toBeTruthy();
    expect(screen.queryByText('Uzupełnij profil z CV')).toBeNull();
  });

  it('never invites a user to start over when both reads fail', () => {
    render(view({ listFailed: true, profileUnavailable: true }));
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.getAllByRole('button', { name: 'Spróbuj ponownie' })).toHaveLength(2);
  });

  it('links from the empty assistant to the existing CV list', () => {
    render(<GenerateRecommendationFail />);
    expect(screen.getByRole('link', { name: 'Otwórz kreator CV' }).getAttribute('href')).toBe(
      '/dashboard/resume'
    );
  });
});

describe('Profile PDF import', () => {
  const maxBytes = 2 * 1024 * 1024;
  function selectFile(name: string, size: number) {
    const { container } = render(view());
    const input = container.querySelector('input[type=file]')!;
    const file = new File([new Uint8Array(size)], name);
    fireEvent.change(input, { target: { files: [file] } });
    return file;
  }

  it.each([
    ['cv.docx', 1024, /w formacie PDF/],
    ['cv.pdf', 0, /pusty/],
    ['cv.pdf', maxBytes + 1, /za duży/],
  ] as const)('rejects %s at %s bytes before upload', (name, size, reason) => {
    selectFile(name, size);
    expect(mocks.upload).not.toHaveBeenCalled();
    expect(mocks.error).toHaveBeenCalledWith(expect.stringMatching(reason));
  });

  it('accepts a PDF at the inclusive limit and opens the imported profile', async () => {
    mocks.upload.mockResolvedValueOnce({ firstName: 'Anna' });
    const file = selectFile('CV.PDF', maxBytes);
    expect(mocks.upload).toHaveBeenCalledWith(file);
    await waitFor(() => expect(mocks.push).toHaveBeenCalledWith('/dashboard/profile'));
  });

  it('leaves importing and manual entry available after a failed upload', async () => {
    mocks.upload.mockRejectedValueOnce(new Error('offline'));
    selectFile('cv.pdf', 1024);
    await screen.findByRole('button', { name: 'Uzupełnij profil z CV' });
    expect(mocks.push).not.toHaveBeenCalled();
    expect(screen.getByRole('link', { name: 'Wybierz kierunek kariery' })).toBeTruthy();
  });
});
