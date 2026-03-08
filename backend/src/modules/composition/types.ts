import { z } from 'zod';

// ── Validation Schemas ──

export const videoIdSchema = z.object({
  params: z.object({ videoId: z.string().min(1) }),
});

export const composeSchema = z.object({
  params: z.object({ videoId: z.string().min(1) }),
  body: z
    .object({
      fps: z.number().int().min(24).max(60).optional(),
      width: z.number().int().min(640).max(3840).optional(),
      height: z.number().int().min(360).max(2160).optional(),
      transitionDuration: z.number().min(0).max(2000).optional(),
      transitionType: z.enum(['none', 'fade', 'crossfade']).optional(),
      showSubtitles: z.boolean().optional(),
      subtitleStyle: z
        .object({
          fontSize: z.number().int().min(12).max(72).optional(),
          fontFamily: z.string().optional(),
          color: z.string().optional(),
          backgroundColor: z.string().optional(),
          position: z.enum(['top', 'center', 'bottom']).optional(),
        })
        .optional(),
    })
    .optional(),
});

// ── Input Types ──

export type ComposeInput = z.infer<typeof composeSchema>['body'];

// ── Composition Data Structures ──

export interface KenBurnsEffect {
  startScale: number;
  endScale: number;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
}

export interface CompositionScene {
  index: number;
  startTime: number; // ms
  endTime: number; // ms
  duration: number; // ms
  asset: {
    id: string;
    type: string;
    source: string;
    url: string;
    metadata: Record<string, unknown>;
  };
  transition: {
    type: 'none' | 'fade' | 'crossfade';
    duration: number; // ms
  };
  kenBurns: KenBurnsEffect;
}

export interface CompositionSubtitle {
  index: number;
  text: string;
  startTime: number; // ms
  endTime: number; // ms
  words: { text: string; start: number; end: number }[];
}

export interface SubtitleStyle {
  fontSize: number;
  fontFamily: string;
  color: string;
  backgroundColor: string;
  position: 'top' | 'center' | 'bottom';
}

export interface CompositionData {
  version: number;
  output: {
    width: number;
    height: number;
    fps: number;
    durationMs: number;
    durationFrames: number;
  };
  audio: {
    file: string;
    durationMs: number;
  };
  scenes: CompositionScene[];
  subtitles: {
    enabled: boolean;
    style: SubtitleStyle;
    entries: CompositionSubtitle[];
  };
  metadata: {
    title: string;
    videoId: string;
    sceneCount: number;
    assetCount: number;
    composedAt: string;
  };
}
