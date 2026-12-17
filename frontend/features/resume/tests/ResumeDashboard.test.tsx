import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { TokenBalanceProvider } from '@/features/billing/components/SubscriptionTokenProvider';

import ResumeDashboard from '../components/resumeDashboard';

const mocks = vi.hoisted(() => ({
  handleCreateResume: vi.fn(),
  handleDeleteResume: vi.fn(),
  handleGenerateResume: vi.fn(),
  push: vi.fn(),
  refresh: vi.fn(),
  replace: vi.fn(),
}));

vi.mock('next/image', () => ({
  default: () => <span data-testid="mock-image" />,
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mocks.push,
    refresh: mocks.refresh,
    replace: mocks.replace,
  }),
}));

vi.mock('@/features/market-analysis/components/GridBackgroundDemo', () => ({
  GridBackgroundDemo: () => null,
}));

vi.mock('../hooks/useResumeDashboardActions', () => ({
  useResumeDashboardActions: () => ({
    handleCreateResume: mocks.handleCreateResume,
    handleDeleteResume: mocks.handleDeleteResume,
    handleGenerateResume: mocks.handleGenerateResume,
    isCreating: false,
    isGenerating: false,
  }),
}));

const availableLimits = {
  canCreateNew: true,
  currentCount: 0,
  maxLimit: 3,
};

const existingCv = {
  id: 'cv-1',
  name: 'CV analityczne',
  isDefault: true,
  createdAt: '2026-11-01',
  lastModifiedAt: '2026-11-05',
  version: 1,
};
const offer = {
  id: '1c98a2c2-df61-46f2-bcce-a240d584cd2d',
  title: 'Analityk danych',
  companyName: 'Przykład',
  sourceLabel: 'SOLID.Jobs',
  description: 'SQL i Python',
  previewOnly: false,
};

const renderWithCv = (fromOffer = true) =>
  render(
    <TokenBalanceProvider tokenBalance={100} subscriptionStatus="None">
      <ResumeDashboard
        initialCvs={[existingCv]}
        initialLimits={{ ...availableLimits, currentCount: 1 }}
        initialOffer={fromOffer ? offer : null}
        autoOpenCreateDialog={fromOffer}
      />
    </TokenBalanceProvider>
  );

class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}

const renderDashboard = ({
  tokenBalance = 100,
  subscriptionStatus = 'None',
}: {
  tokenBalance?: number;
  subscriptionStatus?: 'None' | 'Active' | 'Trialing';
} = {}) =>
  render(
    <TokenBalanceProvider tokenBalance={tokenBalance} subscriptionStatus={subscriptionStatus}>
      <ResumeDashboard initialCvs={[]} initialLimits={availableLimits} />
    </TokenBalanceProvider>
  );

const openCreationPicker = () => {
  fireEvent.click(screen.getByRole('button', { name: 'Stwórz CV' }));
};

const openJobOfferForm = async () => {
  openCreationPicker();
  fireEvent.click(screen.getByRole('button', { name: /Wygeneruj CV pod konkretną ofertę/i }));
  await screen.findByLabelText('Tytuł stanowiska');
};

const fillJobOffer = () => {
  fireEvent.change(screen.getByLabelText('Tytuł stanowiska'), {
    target: { value: 'Senior Frontend Developer' },
  });
  fireEvent.change(screen.getByLabelText('Opis oferty'), {
    target: { value: 'Szukamy osoby znającej React i TypeScript.' },
  });
};

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', ResizeObserverMock);
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    return window.setTimeout(() => callback(performance.now()), 0);
  });
  mocks.handleGenerateResume.mockResolvedValue('success');
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

describe('Existing documents and matched offers', () => {
  it('names the document in both actions and restores focus after cancelling deletion', async () => {
    renderWithCv(false);
    expect(
      screen.getByRole('link', { name: 'Edytuj CV „CV analityczne”' }).getAttribute('href')
    ).toBe('/resume/cv-1');
    const remove = screen.getByRole('button', { name: 'Usuń CV „CV analityczne”' });
    remove.focus();
    fireEvent.click(remove);
    expect(
      await screen.findByRole('alertdialog', { name: 'Usunąć CV „CV analityczne”?' })
    ).toBeTruthy();
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    await waitFor(() => expect(document.activeElement).toBe(remove));
    expect(mocks.handleDeleteResume).not.toHaveBeenCalled();
    expect(mocks.push).not.toHaveBeenCalled();
  });

  it('prefills the offer, keeps edits and confirms the selected copy before generation', async () => {
    renderWithCv();
    expect(await screen.findByDisplayValue(offer.title)).toBeTruthy();
    expect(screen.getByText('Przykład · SOLID.Jobs')).toBeTruthy();
    expect((screen.getByRole('combobox') as HTMLSelectElement).value).toBe(existingCv.id);
    fireEvent.change(screen.getByDisplayValue(offer.description), {
      target: { value: 'Nowy opis' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Stwórz CV' }));
    expect(await screen.findByText(/Kopia CV/)).toBeTruthy();
    expect(mocks.handleGenerateResume).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Generuj' }));
    await waitFor(() =>
      expect(mocks.handleGenerateResume).toHaveBeenCalledWith({
        targetPosition: offer.title,
        jobDescription: 'Nowy opis',
        offerId: offer.id,
        sourceCvId: existingCv.id,
      })
    );
  });

  it('allows the profile instead and prevents another request after the offer expires', async () => {
    mocks.handleGenerateResume.mockResolvedValueOnce('offer-unavailable');
    renderWithCv();
    fireEvent.change(await screen.findByRole('combobox'), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Stwórz CV' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Generuj' }));
    expect((await screen.findByRole('alert')).textContent).toContain(
      'Generowanie nie zostało uruchomione.'
    );
    expect(mocks.handleGenerateResume).toHaveBeenCalledWith({
      targetPosition: offer.title,
      jobDescription: offer.description,
      offerId: offer.id,
    });
    expect((screen.getByRole('button', { name: 'Stwórz CV' }) as HTMLButtonElement).disabled).toBe(
      true
    );
    expect(screen.getByDisplayValue(offer.description)).toBeTruthy();
  });
});

describe('ResumeDashboard CV generation cost confirmation', () => {
  it('creates a blank CV without a token confirmation because the service is free', () => {
    renderDashboard();
    openCreationPicker();

    fireEvent.click(screen.getByRole('button', { name: /Stwórz puste CV/i }));

    expect(mocks.handleCreateResume).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('heading', { name: 'Wygenerować CV pod ofertę?' })).toBeNull();
  });

  it('requires confirmation of the 20-token cost before generating from a job offer', async () => {
    renderDashboard({ tokenBalance: 20 });
    await openJobOfferForm();
    fillJobOffer();

    fireEvent.click(screen.getByRole('button', { name: 'Stwórz CV' }));

    const costTitle = await screen.findByRole('heading', {
      name: 'Wygenerować CV pod ofertę?',
    });
    await waitFor(() => expect(document.activeElement).toBe(costTitle));
    expect(screen.getByText('20 tokenów')).toBeTruthy();
    expect(mocks.handleGenerateResume).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Generuj' }));

    await waitFor(() => expect(mocks.handleGenerateResume).toHaveBeenCalledTimes(1));
    expect(mocks.handleGenerateResume).toHaveBeenCalledWith({
      targetPosition: 'Senior Frontend Developer',
      jobDescription: 'Szukamy osoby znającej React i TypeScript.',
    });
  });

  it('keeps the form values and restores focus when returning from cost confirmation', async () => {
    renderDashboard();
    await openJobOfferForm();
    fillJobOffer();

    fireEvent.click(screen.getByRole('button', { name: 'Stwórz CV' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Wróć' }));

    const formTitle = await screen.findByRole('heading', { name: 'Wygeneruj CV pod ofertę' });
    await waitFor(() => expect(document.activeElement).toBe(formTitle));
    expect((screen.getByLabelText('Tytuł stanowiska') as HTMLInputElement).value).toBe(
      'Senior Frontend Developer'
    );
    expect((screen.getByLabelText('Opis oferty') as HTMLTextAreaElement).value).toBe(
      'Szukamy osoby znającej React i TypeScript.'
    );
  });

  it.each([0, 19])(
    'offers pricing and a free CV before requesting an offer with %i tokens',
    (tokenBalance) => {
      renderDashboard({ tokenBalance });
      openCreationPicker();
      expect(screen.getByText(`Potrzebujesz 20 tokenów. Masz ${tokenBalance}.`)).toBeTruthy();
      expect(screen.getByRole('link', { name: 'Zobacz opcje' }).getAttribute('href')).toBe(
        '/pricing'
      );
      expect(screen.queryByLabelText('Opis oferty')).toBeNull();
      expect(screen.queryByText(/Zostanie pobrane/)).toBeNull();
      fireEvent.click(screen.getByRole('button', { name: /Stwórz puste CV.*Bez opłat/i }));
      expect(mocks.handleCreateResume).toHaveBeenCalledOnce();
      expect(mocks.handleGenerateResume).not.toHaveBeenCalled();
    }
  );

  it.each(['Active', 'Trialing'] as const)(
    'shows included generation before typing for %s accounts',
    (subscriptionStatus) => {
      renderDashboard({ tokenBalance: 0, subscriptionStatus });
      openCreationPicker();
      expect(screen.getByText('W ramach subskrypcji, bez zużycia tokenów')).toBeTruthy();
      expect(screen.queryByText('Zobacz opcje')).toBeNull();
    }
  );

  it('shows the price and balance before opening the job form', () => {
    renderDashboard({ tokenBalance: 20 });
    openCreationPicker();
    expect(screen.getByText('Koszt AI: 20 tokenów. Masz 20.')).toBeTruthy();
    expect(mocks.handleGenerateResume).not.toHaveBeenCalled();
  });

  it('does not charge users with an active subscription', async () => {
    renderDashboard({ tokenBalance: 0, subscriptionStatus: 'Active' });
    await openJobOfferForm();
    fillJobOffer();

    fireEvent.click(screen.getByRole('button', { name: 'Stwórz CV' }));

    expect(
      await screen.findByText(
        'Masz aktywną subskrypcję, więc ta akcja nie wykorzysta żadnych tokenów.'
      )
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Generuj' })).toBeTruthy();
  });

  it('switches to the insufficient-balance state when the backend rejects stale billing data', async () => {
    mocks.handleGenerateResume.mockResolvedValue('insufficient-tokens');
    renderDashboard({ tokenBalance: 100 });
    await openJobOfferForm();
    fillJobOffer();

    fireEvent.click(screen.getByRole('button', { name: 'Stwórz CV' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Generuj' }));

    await waitFor(() => expect(mocks.handleGenerateResume).toHaveBeenCalledTimes(1));
    expect(screen.getByRole('alert').textContent).toContain('Saldo tokenów zmieniło się');
    expect(screen.queryByText(/Zostanie pobrane/)).toBeNull();
    expect(screen.getByRole('link', { name: /Zobacz opcje/ }).getAttribute('target')).toBe(
      '_blank'
    );
    expect(screen.queryByRole('button', { name: 'Generuj' })).toBeNull();
  });

  it('submits only once when the confirmation button is clicked twice', async () => {
    let resolveGeneration: ((result: 'success') => void) | undefined;
    mocks.handleGenerateResume.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveGeneration = resolve;
        })
    );
    renderDashboard();
    await openJobOfferForm();
    fillJobOffer();

    fireEvent.click(screen.getByRole('button', { name: 'Stwórz CV' }));
    const generateButton = await screen.findByRole('button', { name: 'Generuj' });
    fireEvent.click(generateButton);
    fireEvent.click(generateButton);

    expect(mocks.handleGenerateResume).toHaveBeenCalledTimes(1);

    await act(async () => resolveGeneration?.('success'));
  });

  it('shows a limit step in the same dialog when the backend detects a limit race', async () => {
    mocks.handleGenerateResume.mockResolvedValue('limit-reached');
    renderDashboard();
    await openJobOfferForm();
    fillJobOffer();

    fireEvent.click(screen.getByRole('button', { name: 'Stwórz CV' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Generuj' }));

    expect(
      await screen.findByRole('heading', {
        name: 'Osiągnąłeś limit CV dla swojego planu',
      })
    ).toBeTruthy();
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(mocks.handleGenerateResume).toHaveBeenCalledTimes(1);
  });

  it('does not offer a blind retry after an ambiguous backend error', async () => {
    mocks.handleGenerateResume.mockResolvedValue('error');
    renderDashboard();
    await openJobOfferForm();
    fillJobOffer();

    fireEvent.click(screen.getByRole('button', { name: 'Stwórz CV' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Generuj' }));

    expect((await screen.findByRole('alert')).textContent).toContain(
      'nowa pozycja mogła już zostać zapisana'
    );
    expect(screen.queryByRole('button', { name: 'Generuj' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Wróć do dashboardu' })).toBeTruthy();
  });
});
