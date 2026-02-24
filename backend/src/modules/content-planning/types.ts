import { z } from 'zod';
import { SUPPORTED_LANG_CODES } from '../../config/constants';

// ── Shared Enums ──

const videoLengthEnum = z.enum(['SHORT', 'MEDIUM', 'STANDARD', 'LONG', 'EXTENDED']);
const videoStatusEnum = z.enum(['PLANNING', 'SCRIPTING', 'AUDIO_GENERATING', 'TIMING_EXTRACTING', 'ASSET_GATHERING', 'COMPOSING', 'RENDERING', 'OPTIMIZING', 'UPLOADING', 'PUBLISHED', 'FAILED']);
const languageEnum = z.enum(SUPPORTED_LANG_CODES as [string, ...string[]]);

// ── Validation Schemas ──

export const createVideoSchema = z.object({
  body: z.object({
    title: z.string().min(1).max(200),
    niche: z.string().min(1),
    length: videoLengthEnum,
    language: languageEnum.default('en'),
    topic: z.string().min(1).optional(),
    keywords: z.array(z.string()).optional(),
    targetAudience: z.string().optional(),
  }),
});

export const updateVideoSchema = z.object({
  params: z.object({
    id: z.string().min(1),
  }),
  body: z.object({
    title: z.string().min(1).max(200).optional(),
    niche: z.string().min(1).optional(),
    length: videoLengthEnum.optional(),
    language: languageEnum.optional(),
    topic: z.string().min(1).optional(),
    keywords: z.array(z.string()).optional(),
    targetAudience: z.string().optional(),
  }).refine((data: Record<string, unknown>) => Object.keys(data).length > 0, {
    message: 'At least one field is required',
  }),
});

export const listVideosSchema = z.object({
  query: z.object({
    niche: z.string().optional(),
    length: videoLengthEnum.optional(),
    language: languageEnum.optional(),
    status: videoStatusEnum.optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  }),
});

export const videoIdSchema = z.object({
  params: z.object({
    id: z.string().min(1),
  }),
});

// ── Types ──

export type CreateVideoInput = z.infer<typeof createVideoSchema>['body'];
export type UpdateVideoInput = z.infer<typeof updateVideoSchema>['body'];
export type ListVideosQuery = z.infer<typeof listVideosSchema>['query'];
