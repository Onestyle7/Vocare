import { describe, expect, it, vi } from 'vitest';

import { formatDateIfNeeded } from '../hooks/useProfileForm';

vi.mock('../dal/commands', () => ({}));

describe('formatDateIfNeeded', () => {
  it.each([
    ['2022-01-05', '2022-01-05'],
    ['2022-01-05T00:00:00Z', '2022-01-05'],
    ['5.01.2022 00:00:00', '2022-01-05'],
    ['28.02.2023 23:00:00', '2023-02-28'],
    ['01/05/2022 00:00:00', '2022-01-05'],
  ])('reads %s as %s', (input, expected) => {
    expect(formatDateIfNeeded(input)).toBe(expected);
  });

  it.each([undefined, '', 'brak'])('returns undefined for %s', (input) => {
    expect(formatDateIfNeeded(input)).toBeUndefined();
  });
});
