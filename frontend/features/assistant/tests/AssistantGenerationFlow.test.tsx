import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { TokenBalanceProvider } from '@/features/billing/components/SubscriptionTokenProvider';

import AssistantPage from '../components/MainPageAssisstant';
import NoRecommendationsState from '../components/NoRecommendationsState';
import { ASSISTANT_AUTO_GENERATE_CONFIRMATION_KEY } from '../constants';

const mocks = vi.hoisted(() => ({
  autoGenerateQuery: true,
  generating: false,
  handleAutoGenerateRecommendations: vi.fn().mockResolvedValue('success'),
  handleGenerateNewRecommendations: vi.fn().mockResolvedValue('success'),
  push: vi.fn(),
  refresh: vi.fn(),
  replace: vi.fn(),
}));

vi.mock('next/image', () => ({
  default: () => <span data-testid="mock-image" />,
}));

vi.mock('next/navigation', () => ({
  usePathname: () => '/dashboard/assistant',
  useRouter: () => ({
    push: mocks.push,
    refresh: mocks.refresh,
    replace: mocks.replace,
  }),
  useSearchParams: () => ({
    get: (key: string) => (key === 'autoGenerate' && mocks.autoGenerateQuery ? '1' : null),
    toString: () => (mocks.autoGenerateQuery ? 'autoGenerate=1' : ''),
  }),
}));

vi.mock('@/features/profile/components/ProfileProvider', () => ({
  useProfileContext: () => ({ profile: null, isProfileEmpty: true }),
}));

vi.mock('../hooks/useAssistantActions', () => ({
  useAssistantActions: () => ({
    handleAutoGenerateRecommendations: mocks.handleAutoGenerateRecommendations,
    handleGenerateNewRecommendations: mocks.handleGenerateNewRecommendations,
    isAutoGenerating: mocks.generating,
  }),
}));

vi.mock('../components/GenerateRecommendationFail', () => ({
  default: () => <div>Uzupełnij profil</div>,
}));

vi.mock('@/features/market-analysis/components/GridBackgroundDemo', () => ({
  GridBackgroundDemo: () => null,
}));

beforeEach(() => {
  window.history.replaceState(null, '', '/dashboard/assistant?autoGenerate=1');
  mocks.autoGenerateQuery = true;
  mocks.generating = false;
  sessionStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  sessionStorage.clear();
});

describe('Assistant generation entry points', () => {
  it('reports the pending operation even while the old profile is still empty', () => {
    mocks.generating = true;
    const { rerender } = render(
      <AssistantPage initialRecommendation={null} initialJobMatches={[]} />
    );
    expect(screen.getByRole('status').textContent).toContain('Przygotowujemy rekomendacje');
    expect(screen.queryByText('Uzupełnij profil')).toBeNull();
    expect(screen.queryByText(/Success|npm vocare/)).toBeNull();
    mocks.generating = false;
    rerender(<AssistantPage initialRecommendation={null} initialJobMatches={[]} />);
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.getByText('Uzupełnij profil')).toBeTruthy();
  });

  it('consumes a confirmed one-shot auto-generation even with a stale empty profile provider', async () => {
    sessionStorage.setItem(ASSISTANT_AUTO_GENERATE_CONFIRMATION_KEY, '1');

    render(
      <AssistantPage
        initialRecommendation={null}
        initialJobMatches={[]}
        recommendationError={undefined}
        jobMatchesError={undefined}
      />
    );

    await waitFor(() => expect(mocks.handleAutoGenerateRecommendations).toHaveBeenCalledTimes(1));
    expect(sessionStorage.getItem(ASSISTANT_AUTO_GENERATE_CONFIRMATION_KEY)).toBeNull();
    expect(window.location.pathname + window.location.search).toBe('/dashboard/assistant');
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it('removes an unconfirmed autoGenerate query without starting a paid action', async () => {
    render(
      <AssistantPage
        initialRecommendation={null}
        initialJobMatches={[]}
        recommendationError={undefined}
        jobMatchesError={undefined}
      />
    );

    await waitFor(() =>
      expect(window.location.pathname + window.location.search).toBe('/dashboard/assistant')
    );
    expect(mocks.handleAutoGenerateRecommendations).not.toHaveBeenCalled();
  });

  it('discards the pending confirmation on a read outage, including after a retry', () => {
    sessionStorage.setItem(ASSISTANT_AUTO_GENERATE_CONFIRMATION_KEY, '1');
    const { rerender } = render(
      <AssistantPage
        initialRecommendation={null}
        initialJobMatches={[]}
        recommendationError="Błąd odczytu"
      />
    );
    expect(screen.queryByText('Uzupełnij profil')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }));
    expect(mocks.refresh).toHaveBeenCalledOnce();
    expect(sessionStorage.getItem(ASSISTANT_AUTO_GENERATE_CONFIRMATION_KEY)).toBeNull();
    rerender(<AssistantPage initialRecommendation={null} initialJobMatches={[]} />);
    expect(mocks.handleAutoGenerateRecommendations).not.toHaveBeenCalled();
    expect(mocks.handleGenerateNewRecommendations).not.toHaveBeenCalled();
  });

  it('shows the shortfall before opening the generation dialog', () => {
    const onGenerate = vi.fn();
    render(
      <TokenBalanceProvider tokenBalance={0} subscriptionStatus="None">
        <NoRecommendationsState onGenerate={onGenerate} />
      </TokenBalanceProvider>
    );
    expect(screen.getByText('Potrzebujesz 60 tokenów. Masz 0.')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Zobacz opcje' }).getAttribute('href')).toBe(
      '/pricing'
    );
    expect(screen.queryByRole('button', { name: 'Wygeneruj' })).toBeNull();
    expect(onGenerate).not.toHaveBeenCalled();
  });

  it('opens the shared Assistant modal before first manual generation', async () => {
    const onGenerate = vi.fn().mockResolvedValue('success');

    render(
      <TokenBalanceProvider tokenBalance={60} subscriptionStatus="None">
        <NoRecommendationsState onGenerate={onGenerate} />
      </TokenBalanceProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Wygeneruj' }));

    expect(screen.getByRole('heading', { name: 'Wygenerować rekomendacje?' })).toBeTruthy();
    expect(screen.getByText('60 tokenów')).toBeTruthy();
    expect(document.querySelector('.lucide-briefcase-business')).toBeTruthy();
    expect(onGenerate).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Generuj' }));
    await waitFor(() => expect(onGenerate).toHaveBeenCalledTimes(1));
  });
});
