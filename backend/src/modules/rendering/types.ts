import { z } from 'zod';

// ── Validation Schemas ──

export const videoIdSchema = z.object({
  params: z.object({ videoId: z.string().min(1) }),
});

export const renderSchema = z.object({
  params: z.object({ videoId: z.string().min(1) }),
  body: z
    .object({
      crf: z.number().int().min(1).max(51).optional(),
    })
    .optional(),
});

// ── Input Types ──

export type RenderInput = z.infer<typeof renderSchema>['body'];

// ── Progress Tracking ──

export interface RenderProgress {
  progress: number;
  status: 'rendering' | 'done' | 'error';
  error?: string;
}
