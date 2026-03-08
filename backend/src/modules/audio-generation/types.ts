import { z } from 'zod';

// ── Request Schemas ──

export const videoIdSchema = z.object({
  params: z.object({
    videoId: z.string().min(1),
  }),
});

export const generateAudioSchema = z.object({
  params: z.object({
    videoId: z.string().min(1),
  }),
  body: z
    .object({
      voice: z.string().optional(),
    })
    .optional(),
});

// ── Types ──

export interface GenerateAudioInput {
  voice?: string;
}

export interface TTSResponse {
  audioContent: string; // base64-encoded audio
}
