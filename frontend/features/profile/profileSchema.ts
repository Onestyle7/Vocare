import { z } from 'zod';

import { PersonalityType } from '@/lib/types/personalityTypes';
import { Risk } from '@/lib/types/risk';

const certificateEntrySchema = z.object({
  name: z.string().min(1, 'Nazwa certyfikatu jest wymagana'),
  issuer: z.string().optional(),
  issueDate: z.string().optional(),
  expiryDate: z.string().optional(),
  noExpiry: z.boolean().default(false),
});

const educationEntrySchema = z.object({
  institution: z.string().min(1, 'Nazwa instytucji jest wymagana'),
  degree: z.string().optional(),
  field: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  current: z.boolean().default(false),
});

const workExperienceEntrySchema = z.object({
  company: z.string().min(1, 'Nazwa firmy jest wymagana'),
  position: z.string().min(1, 'Stanowisko jest wymagane'),
  responsibilities: z.array(z.string()).default([]),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  current: z.boolean().default(false),
});

const languageEntrySchema = z.object({
  language: z.string().min(1, 'Nazwa języka jest wymagana'),
  level: z.string().optional(),
});

const financialSurveySchema = z.object({
  currentSalary: z
    .preprocess(
      (val) => (val === '' || val === null ? undefined : Number(val)),
      z
        .number({ invalid_type_error: 'Wprowadź poprawną liczbę' })
        .int('Pensja musi być liczbą całkowitą')
        .positive('Pensja musi być liczbą dodatnią')
        .optional()
    )
    .optional(),
  desiredSalary: z
    .preprocess(
      (val) => (val === '' || val === null ? undefined : Number(val)),
      z
        .number({ invalid_type_error: 'Wprowadź poprawną liczbę' })
        .int('Oczekiwana pensja musi być liczbą całkowitą')
        .positive('Oczekiwana pensja musi być liczbą dodatnią')
        .optional()
    )
    .optional(),
  hasLoans: z.boolean().default(false),
  loanDetails: z.string().optional(),
  riskAppetite: z.nativeEnum(Risk).default(Risk.Unknown),
  willingToRelocate: z.boolean().default(false),
});

const baseProfileSchema = z.object({
  firstName: z.string().trim().min(1, 'Imię jest wymagane'),
  lastName: z.string().trim().min(1, 'Nazwisko jest wymagane'),
  country: z.string().trim().min(1, 'Kraj jest wymagany'),
  address: z.string().trim().optional(),
  phoneNumber: z
    .string()
    .trim()
    .transform((value) => value.replace(/[\s().-]/g, ''))
    .optional(),
  education: z.array(educationEntrySchema).optional(),
  workExperience: z.array(workExperienceEntrySchema).optional(),
  skills: z.array(z.string()).optional(),
  softSkills: z.array(z.string()).optional(),
  certificates: z.array(certificateEntrySchema).optional(),
  languages: z.array(languageEntrySchema).optional(),
  additionalInformation: z.string().optional(),
  aboutMe: z.string().optional(),
  willingToRebrand: z.boolean().default(false),
  personalityType: z.nativeEnum(PersonalityType).default(PersonalityType.Unknown),
  financialSurvey: financialSurveySchema.optional(),
});

export const createProfileSchema = baseProfileSchema.superRefine(
  ({ country, phoneNumber }, ctx) => {
    if (!phoneNumber) return;
    const polish = /^(PL|Poland|Polska)$/i.test(country);
    const valid = phoneNumber.startsWith('+48')
      ? /^\+48\d{9}$/.test(phoneNumber)
      : phoneNumber.startsWith('+')
        ? /^\+[1-9]\d{6,14}$/.test(phoneNumber)
        : polish
          ? /^\d{9}$/.test(phoneNumber)
          : /^\d{7,15}$/.test(phoneNumber);
    if (!valid)
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['phoneNumber'],
        message:
          polish || phoneNumber.startsWith('+48')
            ? 'Wpisz 9 cyfr polskiego numeru lub numer międzynarodowy z prefiksem +.'
            : 'Wpisz numer telefonu złożony z 7–15 cyfr, np. +49 151 23456789.',
      });
  }
);

export const updateProfileSchema = createProfileSchema;

export type CreateProfileFormType = z.infer<typeof createProfileSchema>;
export type UpdateProfileFormType = z.infer<typeof updateProfileSchema>;
