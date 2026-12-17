// @vitest-environment node

import { describe, expect, it } from 'vitest';

import { PersonalityType } from '@/lib/types/personalityTypes';

import { createProfileSchema } from '../profileSchema';

const baseProfile = {
  firstName: 'Jan',
  lastName: 'Kowalski',
  country: 'Polska',
  address: 'Krakow',
  phoneNumber: '123456789',
  personalityType: PersonalityType.Unknown,
};

describe('profileSchema workExperience', () => {
  it('does not require legacy description for work experience', () => {
    const result = createProfileSchema.parse({
      ...baseProfile,
      workExperience: [
        {
          company: 'Erli.pl',
          position: 'Marketing Automation Specialist',
        },
      ],
    });

    expect(result.workExperience?.[0]).toEqual({
      company: 'Erli.pl',
      position: 'Marketing Automation Specialist',
      responsibilities: [],
      current: false,
    });
  });

  it('strips legacy description and defaults responsibilities to an empty array', () => {
    const result = createProfileSchema.parse({
      ...baseProfile,
      workExperience: [
        {
          company: 'Erli.pl',
          position: 'Marketing Automation Specialist',
          description: 'Legacy description',
        },
      ],
    });

    expect(result.workExperience?.[0]).not.toHaveProperty('description');
    expect(result.workExperience?.[0].responsibilities).toEqual([]);
  });
});

describe('optional profile information', () => {
  it('allows a profile with no contact data or personality assessment', () => {
    const parsed = createProfileSchema.parse({
      firstName: 'Ala',
      lastName: 'Testowa',
      country: 'Poland',
    });
    expect(parsed.personalityType).toBe(PersonalityType.Unknown);
    expect(parsed.phoneNumber).toBeUndefined();
    expect(parsed.address).toBeUndefined();
  });
  it.each([
    ['Poland', '123 456 789', '123456789'],
    ['Polska', '+48 123-456-789', '+48123456789'],
    ['Germany', '(030) 12345678', '03012345678'],
    ['Poland', '+49 151 23456789', '+4915123456789'],
  ])('normalizes %s numbers like %s', (country, phoneNumber, expected) => {
    expect(createProfileSchema.parse({ ...baseProfile, country, phoneNumber }).phoneNumber).toBe(
      expected
    );
  });
  it.each(['123', '1234567890', '+48 55555', 'abc', '+1234567890123456'])(
    'rejects malformed or incomplete phone %s',
    (phoneNumber) => {
      expect(createProfileSchema.safeParse({ ...baseProfile, phoneNumber }).success).toBe(false);
    }
  );
});
