import { z } from 'zod';

export const roadmapNoteSchema = z.object({
  id: z.string().uuid(),
  title: z.string().trim().min(1).max(200),
  summary: z.string().max(5000),
  x: z.number().int().min(-2147483648).max(2147483647),
  y: z.number().int().min(-2147483648).max(2147483647),
  theme: z.enum(['rose', 'amber', 'mint', 'sky']),
  rotation: z.number().min(-10).max(10),
});

export const roadmapNoteChangesSchema = z.object({
  upsert: z.array(roadmapNoteSchema),
  delete: z.array(z.string().uuid()),
});

export type RoadmapNoteDto = z.infer<typeof roadmapNoteSchema>;
export type RoadmapNoteChanges = z.infer<typeof roadmapNoteChangesSchema>;

export const stepOrderChangeSchema = z
  .object({
    roadmapId: z.string().uuid(),
    earlierStepId: z.string().uuid(),
    laterStepId: z.string().uuid(),
  })
  .refine((value) => value.earlierStepId !== value.laterStepId);

export type StepOrderChange = z.infer<typeof stepOrderChangeSchema>;
