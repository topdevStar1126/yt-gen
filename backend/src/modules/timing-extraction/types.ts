import { z } from 'zod';

// ── Request Schemas ──

export const videoIdSchema = z.object({
  params: z.object({
    videoId: z.string().min(1),
  }),
});

// ── Timing Data Types ──

export interface WordTiming {
  text: string;
  start: number; // milliseconds
  end: number;   // milliseconds
  confidence: number;
}

export interface SentenceTiming {
  text: string;
  start: number;
  end: number;
  words: WordTiming[];
}

export interface TimingData {
  words: WordTiming[];
  sentences: SentenceTiming[];
  audioDuration: number; // milliseconds
  confidence: number;    // average confidence
  language: string;
}
