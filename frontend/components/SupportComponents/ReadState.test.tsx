import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { canRetainRead } from '@/lib/types/result';

import { ReadState } from './ReadState';

const refresh = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const state = (failed: boolean, retain: boolean, value = 'Zapisane CV') => (
  <ReadState title="Błąd odczytu" description="Ponów odczyt" failed={failed} retain={retain}>
    <input defaultValue={value} aria-label="Dokument" />
  </ReadState>
);

describe('ReadState', () => {
  it('preserves the mounted editor and its unsaved text during an outage and retry', () => {
    const { rerender } = render(state(false, true));
    const input = screen.getByRole('textbox');
    fireEvent.change(input, { target: { value: 'W trakcie edycji' } });
    rerender(state(true, true));
    expect(screen.getByText(/Mogą być nieaktualne/)).toBeTruthy();
    expect(screen.getByDisplayValue('W trakcie edycji')).toBe(input);
    fireEvent.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }));
    expect(refresh).toHaveBeenCalledOnce();
    rerender(state(false, true));
    expect(screen.getByDisplayValue('W trakcie edycji')).toBe(input);
    expect(screen.queryByText('Błąd odczytu')).toBeNull();
  });

  it('clears previously visible data if access was denied', () => {
    const { rerender } = render(state(false, true));
    rerender(state(true, false));
    expect(screen.queryByRole('textbox')).toBeNull();
    rerender(state(true, true));
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  it('does not restore a previous empty state as evidence of no records', () => {
    const { rerender } = render(state(false, false));
    rerender(state(true, true));
    expect(screen.getByText('Ponów odczyt')).toBeTruthy();
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  it.each([
    [503, true],
    [401, false],
    [403, false],
    [404, false],
    [undefined, false],
  ] as const)('limits retention for status %s', (status, allowed) => {
    expect(canRetainRead({ type: 'GenericApiError', message: '', details: { status } })).toBe(
      allowed
    );
  });
});
