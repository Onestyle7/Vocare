import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CvAnalysisDrawer } from '../components/CvAnalysisDrawer';

const service = vi.hoisted(() => ({ get: vi.fn(), analyze: vi.fn(), navigate: vi.fn() }));
vi.mock('../dal/commands', () => ({
  getCvAnalysisCommand: service.get,
  analyzeCvCommand: service.analyze,
}));
vi.mock('@/features/billing/components/SubscriptionTokenProvider', () => ({
  useTokenBalanceContext: () => ({ tokenBalance: 80, hasActiveSubscription: false }),
}));
vi.mock('@/components/ui/chart', () => ({ ChartContainer: () => null }));
vi.mock('next/image', () => ({ default: () => null }));

const result = {
  analyzedAt: '2026-12-10T12:00:00Z',
  analyzedTargetPosition: '',
  overallScore: 67,
  targetPositionScore: 0,
  topImprovements: [],
  sectionScores: [{ sectionName: 'Work', score: 61, insights: ['Dodaj konkretne przykłady.'] }],
};
function Harness({
  targetPosition,
  activeSection,
}: {
  targetPosition?: string;
  activeSection?: string;
}) {
  const [open, setOpen] = useState(true);
  return (
    <CvAnalysisDrawer
      open={open}
      onOpenChange={setOpen}
      cvId="example"
      cvName="CV analityczne"
      targetPosition={targetPosition}
      activeSection={activeSection}
      onNavigateToSection={service.navigate}
    />
  );
}
beforeEach(() => {
  service.get.mockResolvedValue([null, result]);
});
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

describe('CvAnalysisDrawer', () => {
  it('opens a recommendation in place, then passes focus to editing only after closing', async () => {
    render(<Harness />);
    const progress = await screen.findByRole('progressbar', { name: 'Doświadczenie' });
    expect(progress.getAttribute('aria-valuetext')).toBe('61 na 100');
    expect(document.querySelector('time')?.dateTime).toBe('2026-12-10T12:00:00.000Z');
    fireEvent.click(screen.getByText('Doświadczenie'));
    expect(progress.closest('details')?.open).toBe(true);
    expect(service.navigate).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Edytuj doświadczenie' }));
    await waitFor(() => expect(service.navigate).toHaveBeenCalledWith('experience', 'Work'));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(service.analyze).not.toHaveBeenCalled();
  });
  it('returns to the same recommendation without spending tokens', async () => {
    render(<Harness activeSection="Work" />);
    const summary = (await screen.findByText('Doświadczenie')).closest('summary');
    await waitFor(() => expect(document.activeElement).toBe(summary));
    expect(summary?.closest('details')?.open).toBe(true);
    expect(service.analyze).not.toHaveBeenCalled();
  });
  it('offers to set the missing role without displaying a zero score', async () => {
    render(<Harness targetPosition="   " />);
    fireEvent.click(await screen.findByRole('button', { name: 'Ustaw stanowisko' }));
    await waitFor(() => expect(service.navigate).toHaveBeenCalledWith('target', 'target'));
    expect(service.analyze).not.toHaveBeenCalled();
  });
  it.each([
    ['', 0],
    ['Grafik', 76],
    [null, 0],
  ])(
    'does not present a previous target (%s) as the current one',
    async (analyzedTargetPosition, targetPositionScore) => {
      service.get.mockResolvedValueOnce([
        null,
        { ...result, analyzedTargetPosition, targetPositionScore },
      ]);
      render(<Harness targetPosition="Analityk" />);
      expect(await screen.findByText('Brak aktualnej oceny dopasowania')).toBeTruthy();
      expect(screen.queryByRole('progressbar', { name: 'Dopasowanie do stanowiska' })).toBeNull();
      expect(service.analyze).not.toHaveBeenCalled();
    }
  );
  it('labels the matching target score and requests payment confirmation explicitly', async () => {
    service.get.mockResolvedValueOnce([
      null,
      { ...result, analyzedTargetPosition: 'Analityk', targetPositionScore: 87 },
    ]);
    render(<Harness targetPosition="Analityk" />);
    expect(
      (await screen.findByRole('progressbar', { name: 'Dopasowanie do stanowiska' })).getAttribute(
        'aria-valuenow'
      )
    ).toBe('87');
    fireEvent.click(screen.getByRole('button', { name: 'Analizuj ponownie' }));
    expect(screen.getByRole('alertdialog').textContent).toContain('10 tokenów');
    expect(service.analyze).not.toHaveBeenCalled();
  });
  it('retries reading the saved result without opening a paid analysis', async () => {
    service.get.mockResolvedValueOnce([{ type: 'Network' }, null]);
    render(<Harness />);
    fireEvent.click(await screen.findByRole('button', { name: 'Spróbuj ponownie' }));
    expect(await screen.findByText('Brak stanowiska docelowego')).toBeTruthy();
    expect(service.get).toHaveBeenCalledTimes(2);
    expect(service.analyze).not.toHaveBeenCalled();
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });
});
