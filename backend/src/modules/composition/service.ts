import { Prisma } from '@prisma/client';
import { getPrisma } from '../../config/database';
import { NotFoundError, ValidationError } from '../../utils/errors';
import { logger } from '../../utils/logger';
import {
  ComposeInput,
  CompositionData,
  CompositionScene,
  CompositionSubtitle,
  KenBurnsEffect,
  SubtitleStyle,
} from './types';
import { TimingData } from '../timing-extraction/types';

// ── Defaults ──

const DEFAULT_FPS = 30;
const DEFAULT_WIDTH = 1920;
const DEFAULT_HEIGHT = 1080;
const DEFAULT_TRANSITION_DURATION = 500; // ms
const DEFAULT_TRANSITION_TYPE = 'crossfade' as const;

const DEFAULT_SUBTITLE_STYLE: SubtitleStyle = {
  fontSize: 32,
  fontFamily: 'Inter, Arial, sans-serif',
  color: '#FFFFFF',
  backgroundColor: 'rgba(0, 0, 0, 0.6)',
  position: 'bottom',
};

// ── Compose ──

export async function compose(videoId: string, input?: ComposeInput) {
  const video = await loadAndValidate(videoId, ['ASSET_GATHERING']);
  if (video.compositionData) {
    throw new ValidationError('Composition already exists. Use re-compose to replace it');
  }
  return saveComposition(video, input);
}

export async function reCompose(videoId: string, input?: ComposeInput) {
  const video = await loadAndValidate(videoId, ['ASSET_GATHERING', 'COMPOSING']);
  return saveComposition(video, input);
}

export async function getComposition(videoId: string) {
  const prisma = getPrisma();

  const video = await prisma.video.findUnique({
    where: { id: videoId },
    select: { id: true, status: true, compositionData: true },
  });

  if (!video) throw new NotFoundError('Video');
  if (!video.compositionData) throw new NotFoundError('Composition');

  return {
    videoId: video.id,
    status: video.status,
    composition: video.compositionData as unknown as CompositionData,
  };
}

// ── Shared Helpers ──

async function loadAndValidate(videoId: string, allowedStatuses: string[]) {
  const prisma = getPrisma();

  const video = await prisma.video.findUnique({
    where: { id: videoId },
    include: { script: true, assets: { orderBy: { startTime: 'asc' } } },
  });

  if (!video) throw new NotFoundError('Video');
  if (!allowedStatuses.includes(video.status)) {
    throw new ValidationError(`Video must be in ${allowedStatuses.join(' or ')} status`);
  }
  if (!video.timingData) throw new ValidationError('Timing data must exist before composing');
  if (!video.script) throw new ValidationError('Script must exist before composing');
  if (!video.audioFile) throw new ValidationError('Audio file must exist before composing');
  if (video.assets.length === 0) throw new ValidationError('Assets must exist before composing');

  return video;
}

async function saveComposition(video: { id: string } & VideoWithRelations, input?: ComposeInput) {
  const prisma = getPrisma();
  const compositionData = buildComposition(video, input);

  const updated = await prisma.video.update({
    where: { id: video.id },
    data: {
      compositionData: compositionData as unknown as Prisma.InputJsonValue,
      status: 'COMPOSING',
    },
  });

  logger.info('Composition complete', { videoId: video.id, scenes: compositionData.scenes.length });

  return {
    videoId: updated.id,
    status: updated.status,
    composition: compositionData,
  };
}

// ── Core Builder ──

interface VideoWithRelations {
  id: string;
  title: string;
  audioFile: string | null;
  audioDuration: number | null;
  timingData: unknown;
  assets: {
    id: string;
    type: string;
    source: string;
    url: string;
    startTime: number | null;
    endTime: number | null;
    metadata: unknown;
  }[];
}

function buildComposition(video: VideoWithRelations, input?: ComposeInput): CompositionData {
  const timing = video.timingData as unknown as TimingData;
  const fps = input?.fps ?? DEFAULT_FPS;
  const width = input?.width ?? DEFAULT_WIDTH;
  const height = input?.height ?? DEFAULT_HEIGHT;
  const transitionType = input?.transitionType ?? DEFAULT_TRANSITION_TYPE;
  const transitionDuration = input?.transitionDuration ?? DEFAULT_TRANSITION_DURATION;
  const showSubtitles = input?.showSubtitles !== false;

  const durationMs = timing.audioDuration;
  const durationFrames = Math.ceil((durationMs / 1000) * fps);

  // Build scenes from assets
  const scenes = buildScenes(video.assets, transitionType, transitionDuration, durationMs);

  // Build subtitles from timing sentences
  const subtitleStyle: SubtitleStyle = {
    ...DEFAULT_SUBTITLE_STYLE,
    ...input?.subtitleStyle,
  };
  const subtitleEntries = buildSubtitles(timing);

  const compositionData: CompositionData = {
    version: 1,
    output: {
      width,
      height,
      fps,
      durationMs,
      durationFrames,
    },
    audio: {
      file: video.audioFile!,
      durationMs,
    },
    scenes,
    subtitles: {
      enabled: showSubtitles,
      style: subtitleStyle,
      entries: subtitleEntries,
    },
    metadata: {
      title: video.title,
      videoId: video.id,
      sceneCount: scenes.length,
      assetCount: video.assets.length,
      composedAt: new Date().toISOString(),
    },
  };

  return compositionData;
}

// ── Scene Builder ──

function buildScenes(
  assets: VideoWithRelations['assets'],
  transitionType: 'none' | 'fade' | 'crossfade',
  transitionDuration: number,
  totalDuration: number,
): CompositionScene[] {
  const scenes: CompositionScene[] = [];

  for (let i = 0; i < assets.length; i++) {
    const asset = assets[i];
    const startTime = asset.startTime ?? 0;
    const endTime = asset.endTime ?? totalDuration;

    // First scene: no transition in, last scene: extend to total duration if close
    const isLast = i === assets.length - 1;
    const sceneEnd = isLast && totalDuration - endTime < 1000 ? totalDuration : endTime;

    scenes.push({
      index: i,
      startTime,
      endTime: sceneEnd,
      duration: sceneEnd - startTime,
      asset: {
        id: asset.id,
        type: asset.type,
        source: asset.source,
        url: asset.url,
        metadata: (asset.metadata as Record<string, unknown>) ?? {},
      },
      transition: {
        type: i === 0 ? 'none' : transitionType,
        duration: i === 0 ? 0 : transitionDuration,
      },
      kenBurns: generateKenBurns(i),
    });
  }

  return scenes;
}

// ── Ken Burns Generator ──

// Predefined motion patterns for variety — alternates zoom direction and drift
const KEN_BURNS_PRESETS: KenBurnsEffect[] = [
  { startScale: 1.0, endScale: 1.15, startX: -2, startY: -1, endX: 2, endY: 1 },   // zoom in, drift right-down
  { startScale: 1.15, endScale: 1.0, startX: 2, startY: 1, endX: -2, endY: -1 },   // zoom out, drift left-up
  { startScale: 1.0, endScale: 1.12, startX: 3, startY: 0, endX: -3, endY: 0 },    // zoom in, pan left
  { startScale: 1.12, endScale: 1.0, startX: 0, startY: 2, endX: 0, endY: -2 },    // zoom out, pan up
  { startScale: 1.0, endScale: 1.18, startX: -3, startY: 1, endX: 1, endY: -1 },   // zoom in, drift diagonal
  { startScale: 1.18, endScale: 1.02, startX: 1, startY: -2, endX: -1, endY: 2 },  // zoom out, drift opposite
];

function generateKenBurns(sceneIndex: number): KenBurnsEffect {
  return KEN_BURNS_PRESETS[sceneIndex % KEN_BURNS_PRESETS.length];
}

// ── Subtitle Builder ──

function buildSubtitles(timing: TimingData): CompositionSubtitle[] {
  return timing.sentences.map((sentence, i) => ({
    index: i,
    text: sentence.text,
    startTime: sentence.start,
    endTime: sentence.end,
    words: sentence.words.map((w) => ({
      text: w.text,
      start: w.start,
      end: w.end,
    })),
  }));
}
