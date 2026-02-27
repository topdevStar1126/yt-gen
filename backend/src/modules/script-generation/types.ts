import { z } from 'zod';

// ── Request Schemas ──

export const videoIdSchema = z.object({
  params: z.object({
    videoId: z.string().min(1),
  }),
});

export const updateScriptSchema = z.object({
  params: z.object({
    videoId: z.string().min(1),
  }),
  body: z
    .object({
      content: z.string().min(1).optional(),
      sections: z
        .array(
          z.object({
            title: z.string().min(1),
            content: z.string().min(1),
            durationSeconds: z.number().positive(),
          }),
        )
        .min(1)
        .optional(),
    })
    .refine((data: Record<string, unknown>) => Object.keys(data).length > 0, {
      message: 'At least one field is required',
    }),
});

// ── Gemini Output Schema ──

export const scriptOutputSchema = z.object({
  title: z.string().describe('SEO-optimized YouTube video title, catchy and under 100 characters'),
  description: z.string().describe('YouTube video description, 2-3 paragraphs with keywords'),
  tags: z.array(z.string()).describe('10-15 relevant YouTube SEO tags'),
  sections: z
    .array(
      z.object({
        title: z.string().describe('Section heading'),
        content: z.string().describe('Full narration script for this section'),
        durationSeconds: z.number().describe('Estimated spoken duration in seconds'),
      }),
    )
    .min(1)
    .describe('Ordered list of script sections from intro to outro'),
});

// ── Types ──

export type UpdateScriptInput = z.infer<typeof updateScriptSchema>['body'];
export type ScriptOutput = z.infer<typeof scriptOutputSchema>;
