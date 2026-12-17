import { z } from 'zod';

export const latestMarketAnalysisSchema = z.object({
  analyzedAt: z.string().nullish(),
  industryStatistics: z.array(z.object({ industry: z.string() })),
  skillDemand: z.array(z.object({ skill: z.string() })),
  marketTrends: z.array(z.object({ trendName: z.string() })),
});
