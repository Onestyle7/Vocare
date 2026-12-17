import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import MarketingButton from './assistant-button';
import { Button } from './button';
import { ButtonForm } from './button-form';

afterEach(cleanup);

describe('Przyciski Vocare', () => {
  it.each([Button, ButtonForm, MarketingButton])(
    'obsługuje fokus i blokuje akcję po wyłączeniu',
    (Component) => {
      const onClick = vi.fn();
      render(
        <Component disabled onClick={onClick}>
          Zapisz
        </Component>
      );
      const button = screen.getByRole('button', { name: 'Zapisz' });
      expect(button.className).toContain('focus-visible:outline-2');
      fireEvent.click(button);
      expect(onClick).not.toHaveBeenCalled();
    }
  );

  it('zachowuje semantykę i większą wysokość akcji formularza', () => {
    render(<ButtonForm type="submit">Zaloguj się</ButtonForm>);
    const submit = screen.getByRole('button', { name: 'Zaloguj się' });
    expect(submit.getAttribute('type')).toBe('submit');
    expect(submit.className).toContain('min-h-[46px]');
    expect(submit.className).not.toContain('h-9');
  });

  it('nie zagnieżdża odnośnika w przycisku', () => {
    render(
      <>
        <Button asChild>
          <a href="/dashboard">Pulpit</a>
        </Button>
        <MarketingButton href="/pricing">Cennik</MarketingButton>
      </>
    );
    expect(screen.getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual([
      '/dashboard',
      '/pricing',
    ]);
    expect(screen.queryByRole('button')).toBeNull();
  });
});
