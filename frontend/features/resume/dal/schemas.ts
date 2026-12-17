import { z } from 'zod';

const cvSummarySchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  createdAt: z.string(),
  lastModifiedAt: z.string(),
  version: z.number(),
  isDefault: z.boolean(),
  targetPosition: z
    .string()
    .nullish()
    .transform((value) => value ?? undefined),
  notes: z
    .string()
    .nullish()
    .transform((value) => value ?? undefined),
});

export const cvListSchema = z.array(cvSummarySchema);
export const cvLimitsSchema = z.object({
  currentCount: z.number().int().nonnegative(),
  maxLimit: z.number().int().nonnegative(),
  canCreateNew: z.boolean(),
});

// Older CVs can omit collections. Keep the existing field normalizer responsible
// for those defaults, but never turn an absent document into a blank editor.
const entries = z.array(z.object({})).nullish();
export const cvDetailsSchema = cvSummarySchema.extend({
  cvData: z.object({
    basics: z.object({}).nullish(),
    work: entries,
    education: entries,
    projects: entries,
    certificates: entries,
    social: entries,
    languages: entries,
    skills: z.array(z.string()).nullish(),
    hobbies: z.array(z.string()).nullish(),
  }),
});
