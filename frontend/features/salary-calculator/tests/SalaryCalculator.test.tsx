import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import SalaryCalculator from '@/features/salary-calculator/components/SalaryCalculator';

const { trackEvent } = vi.hoisted(() => ({ trackEvent: vi.fn() }));

vi.mock('@/lib/utils/tracking', () => ({ trackEvent }));

class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}

describe('SalaryCalculator', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('ResizeObserver', ResizeObserverMock);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it.each(['8 000,50', '8\u00a0000,50 zł', '8\u202f000,50 zł', '8000.50', '8000,5'])(
    'keeps the grosze in %s in the field, slider and calculation',
    (value) => {
      render(<SalaryCalculator />);
      const input = screen.getByLabelText('Wynagrodzenie brutto miesięcznie');
      fireEvent.change(input, { target: { value } });
      expect((input as HTMLInputElement).value).toBe(value);
      const slider = screen.getByRole('slider', { name: 'Wynagrodzenie brutto' });
      expect(slider.getAttribute('aria-valuenow')).toBe('8000.5');
      expect(slider.getAttribute('aria-valuetext')?.replace(/\s/g, '')).toBe('8000,50zł');
      expect(
        screen.getByText('Wynagrodzenie brutto').nextElementSibling?.textContent?.replace(/\s/g, '')
      ).toBe('8000,50zł');
    }
  );

  it.each(['-8000', '8 00,50', '8000,501', '99999999', '1 000 000,01', '0', '80abc00', '8.000,50'])(
    'keeps invalid input %s editable and clears misleading results',
    (value) => {
      render(<SalaryCalculator />);
      const input = screen.getByLabelText('Wynagrodzenie brutto miesięcznie');
      fireEvent.change(input, { target: { value } });
      expect(input.getAttribute('aria-invalid')).toBe('true');
      expect(screen.getByRole('alert')).toBeTruthy();
      expect(screen.queryByRole('slider')).toBeNull();
      expect(screen.queryByText('Wynagrodzenie brutto')).toBeNull();
      fireEvent.change(input, { target: { value: '8000' } });
      expect(screen.queryByRole('alert')).toBeNull();
      expect(screen.getByRole('slider').getAttribute('aria-valuenow')).toBe('8000');
    }
  );

  it.each(['999,99', '60 000,01', '1 000 000'])(
    'calculates %s beyond the slider range without clamping it',
    (value) => {
      render(<SalaryCalculator />);
      fireEvent.change(screen.getByLabelText('Wynagrodzenie brutto miesięcznie'), {
        target: { value },
      });
      expect(screen.queryByRole('slider')).toBeNull();
      expect(
        screen.getByText('Wynagrodzenie brutto').nextElementSibling?.textContent?.replace(/\s/g, '')
      ).toBe(value.replace(/\s/g, '') + (value.includes(',') ? '' : ',00') + 'zł');
    }
  );

  it('allows clearing the field without showing a validation error or a previous result', () => {
    render(<SalaryCalculator />);
    fireEvent.change(screen.getByLabelText('Wynagrodzenie brutto miesięcznie'), {
      target: { value: '' },
    });
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByText(/Wpisz kwotę wynagrodzenia/)).toBeTruthy();
    expect(screen.queryByText('Wynagrodzenie brutto')).toBeNull();
  });

  it('reports nothing when the calculator is only displayed', () => {
    render(<SalaryCalculator />);

    expect(trackEvent).not.toHaveBeenCalled();
  });

  it('reports usage once per visit, with the tool name and no amounts', () => {
    render(<SalaryCalculator />);

    const amount = screen.getByLabelText('Wynagrodzenie brutto miesięcznie');
    fireEvent.change(amount, { target: { value: '9000' } });
    fireEvent.change(amount, { target: { value: '12000' } });
    fireEvent.click(screen.getByRole('switch', { name: /Mam mniej niż 26 lat/ }));

    expect(trackEvent).toHaveBeenCalledOnce();
    expect(trackEvent).toHaveBeenCalledWith('ToolUsed', { toolName: 'salary_calculator' });
  });

  it('counts choosing a contract type as usage', () => {
    render(<SalaryCalculator />);

    fireEvent.click(screen.getByRole('button', { name: /Umowa zlecenie/ }));

    expect(trackEvent).toHaveBeenCalledOnce();
  });
});
