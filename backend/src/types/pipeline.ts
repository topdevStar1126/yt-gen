import { VideoLength, PipelineStep, SupportedLanguage } from './video';

export interface VideoConfig {
  niche: string;
  length: VideoLength;
  language: SupportedLanguage;
  topic?: string;
  keywords?: string[];
  targetAudience?: string;
}

export interface VideoMeta {
  title: string;
  description: string;
  tags: string[];
  thumbnailPrompt?: string;
}

export interface PipelineConfig {
  videoId: string;
  startFrom?: PipelineStep;
  stopAfter?: PipelineStep;
  skipSteps?: PipelineStep[];
}

export interface PipelineResult {
  videoId: string;
  step: PipelineStep;
  success: boolean;
  data?: Record<string, unknown>;
  error?: string;
  durationMs: number;
}
