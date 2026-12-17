import { z } from 'zod';

export const recommendationSchema = z.object({
  recommendation: z.object({ nextSteps: z.array(z.string()) }),
  careerPaths: z.array(z.object({ id: z.string(), careerName: z.string() })),
});

export const jobMatchesSchema = z.array(
  z.object({
    careerPathName: z.string(),
    matchedOffers: z.array(
      z.object({
        id: z.string(),
        title: z.string(),
        descriptionPreview: z.string().nullish(),
        source: z.string().nullish(),
      })
    ),
  })
);

export const jobOfferDetailsSchema = z.object({
  id: z.string().uuid(),
  title: z.string().trim().min(1),
  companyName: z.string(),
  country: z.string(),
  description: z.string(),
  plainTextDescription: z.string().optional(),
  category: z.string(),
  skills: z.array(z.string()),
  isActive: z.boolean(),
});
