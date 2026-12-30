// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { DateField } from '../components/settings/DateField';
import { LanguageEditor, WorkExperienceEditor } from '../components/settings/entryEditors';
import { TagInput } from '../components/TagInput';

beforeAll(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  );
});
afterEach(cleanup);

const job = {
  company: 'Acme',
  position: 'Analityk',
  responsibilities: ['Raporty'],
  startDate: '2022-01-10',
  endDate: '2023-05-31',
  current: false,
};

const type = (label: RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe('WorkExperienceEditor', () => {
  it('shows which fields are missing and does not add an incomplete entry', () => {
    const onChange = vi.fn();
    render(<WorkExperienceEditor value={[]} onChange={onChange} />);

    fireEvent.click(screen.getByRole('button', { name: 'Dodaj doświadczenie' }));
    fireEvent.click(screen.getByRole('button', { name: 'Dodaj' }));

    expect(screen.getAllByText('To pole jest wymagane')).toHaveLength(3);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('rejects an end date before the start date', () => {
    const onChange = vi.fn();
    render(
      <WorkExperienceEditor value={[{ ...job, endDate: '2021-01-01' }]} onChange={onChange} />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Edytuj: Analityk' }));
    fireEvent.click(screen.getByRole('button', { name: 'Zastosuj' }));

    expect(screen.getByText(/wcześniejsza niż początkowa/)).toBeTruthy();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('edits the chosen entry in place and clears the end date for a current job', () => {
    const onChange = vi.fn();
    const other = { ...job, position: 'Stażysta' };
    render(<WorkExperienceEditor value={[other, job]} onChange={onChange} />);

    fireEvent.click(screen.getByRole('button', { name: 'Edytuj: Analityk' }));
    type(/Stanowisko/, 'Starszy analityk');
    fireEvent.click(screen.getByLabelText('Obecnie tu pracuję'));
    fireEvent.click(screen.getByRole('button', { name: 'Zastosuj' }));

    expect(onChange).toHaveBeenCalledWith([
      other,
      { ...job, position: 'Starszy analityk', current: true, endDate: '' },
    ]);
  });
});

describe('DateField', () => {
  it('returns the picked day without a time zone shift', () => {
    const onChange = vi.fn();
    render(<DateField id="date" value="2022-01-10" onChange={onChange} />);
    expect(screen.getByRole('button').textContent).toBe('10 sty 2022');

    fireEvent.click(screen.getByRole('button'));
    fireEvent.click(screen.getByRole('button', { name: /25 stycznia 2022/ }));

    expect(onChange).toHaveBeenCalledWith('2022-01-25');
  });

  it('blocks days before the minimum and can be cleared', () => {
    const onChange = vi.fn();
    render(
      <DateField id="date" value="2022-01-20" min="2022-01-15" clearable onChange={onChange} />
    );

    fireEvent.click(screen.getByRole('button'));
    const tooEarly = screen.getByRole<HTMLButtonElement>('button', { name: /14 stycznia 2022/ });
    expect(tooEarly.disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Wyczyść datę' }));

    expect(onChange).toHaveBeenCalledWith('');
  });
});

describe('LanguageEditor', () => {
  it('keeps a level imported from a CV that is not on the list', () => {
    const onChange = vi.fn();
    render(<LanguageEditor value={[{ language: 'angielski', level: 'B2' }]} onChange={onChange} />);
    expect(screen.getByText('B2')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Edytuj: angielski' }));
    fireEvent.click(screen.getByRole('button', { name: 'Zastosuj' }));

    expect(onChange).toHaveBeenCalledWith([{ language: 'angielski', level: 'B2' }]);
  });
});

describe('TagInput', () => {
  it('adds on Enter and blur, and skips duplicates', () => {
    function Harness() {
      const [tags, setTags] = useState(['Excel']);
      return <TagInput value={tags} onChange={setTags} aria-label="Umiejętności" />;
    }
    render(<Harness />);
    const input = screen.getByLabelText('Umiejętności');

    fireEvent.change(input, { target: { value: 'SQL' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    fireEvent.change(input, { target: { value: 'excel' } });
    fireEvent.blur(input);
    fireEvent.change(input, { target: { value: 'Python' } });
    fireEvent.blur(input);

    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Excel',
      'SQL',
      'Python',
    ]);
  });
});
