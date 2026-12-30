// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { CertificateEditor } from '../components/settings/entryEditors';
import { searchCertificates } from '../knownCertificates';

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

describe('searchCertificates', () => {
  it.each([
    ['istqb', 'ISTQB Certified Tester Foundation Level (CTFL)', 'ISTQB'],
    ['AZ900', 'Microsoft Azure Fundamentals (AZ-900)', 'Microsoft'],
    ['az-900', 'Microsoft Azure Fundamentals (AZ-900)', 'Microsoft'],
    ['fce', 'B2 First (FCE)', 'Cambridge English'],
    [
      'wozek widlowy',
      'Uprawnienia UDT: wózki jezdniowe podnośnikowe',
      'Urząd Dozoru Technicznego (UDT)',
    ],
    ['prawo jazdy', 'Prawo jazdy kat. A', undefined],
  ])('finds "%s"', (query, name, issuer) => {
    expect(searchCertificates(query)[0]).toEqual({ name, issuer });
  });

  it.each(['', 'a', 'certyfikat ktorego nie ma'])('returns nothing for "%s"', (query) => {
    expect(searchCertificates(query)).toEqual([]);
  });
});

describe('CertificateEditor suggestions', () => {
  const onChange = vi.fn();
  const nameField = () => screen.getByLabelText<HTMLInputElement>(/Nazwa/);
  const issuerField = () => screen.getByLabelText<HTMLInputElement>(/Wystawca/);
  const type = (field: HTMLElement, value: string) =>
    fireEvent.change(field, { target: { value } });

  beforeEach(() => {
    onChange.mockClear();
    render(<CertificateEditor value={[]} onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Dodaj certyfikat' }));
  });

  it('fills the name and the issuer from the picked suggestion', () => {
    type(nameField(), 'istqb');
    fireEvent.click(screen.getByRole('option', { name: /CTFL\)/ }));

    expect(nameField().value).toBe('ISTQB Certified Tester Foundation Level (CTFL)');
    expect(issuerField().value).toBe('ISTQB');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('keeps an issuer typed by hand', () => {
    type(issuerField(), 'SJSI');
    type(nameField(), 'istqb');
    fireEvent.click(screen.getByRole('option', { name: /CTFL\)/ }));

    expect(issuerField().value).toBe('SJSI');
  });

  it('replaces an issuer that came from an earlier suggestion', () => {
    type(nameField(), 'prince2');
    fireEvent.click(screen.getAllByRole('option')[0]);
    type(nameField(), 'fce');
    fireEvent.click(screen.getByRole('option', { name: /FCE/ }));

    expect(issuerField().value).toBe('Cambridge English');
  });

  it('adds a certificate without an issuer', () => {
    type(nameField(), 'Prawo jazdy kat. B');
    fireEvent.click(screen.getByRole('button', { name: 'Dodaj' }));

    expect(onChange).toHaveBeenCalledWith([{ name: 'Prawo jazdy kat. B', issuer: '', date: '' }]);
  });

  it('picks with the keyboard and accepts a certificate from outside the list', () => {
    type(nameField(), 'pmp');
    fireEvent.keyDown(nameField(), { key: 'ArrowDown' });
    fireEvent.keyDown(nameField(), { key: 'Enter' });
    expect(issuerField().value).toBe('Project Management Institute (PMI)');

    type(nameField(), 'Mój własny kurs');
    type(issuerField(), 'Moja firma');
    fireEvent.click(screen.getByRole('button', { name: 'Dodaj' }));
    expect(onChange).toHaveBeenCalledWith([
      { name: 'Mój własny kurs', issuer: 'Moja firma', date: '' },
    ]);
  });
});
