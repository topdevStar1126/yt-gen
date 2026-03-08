import { AssemblyAI } from 'assemblyai';
import { Prisma } from '@prisma/client';
import { getPrisma } from '../../config/database';
import { apiConfig } from '../../config/apis';
import { LANGUAGES } from '../../config/constants';
import { NotFoundError, ValidationError, ExternalServiceError } from '../../utils/errors';
import { logger } from '../../utils/logger';
import { TimingData, WordTiming, SentenceTiming } from './types';

// ── Lazy singleton ──

let client: AssemblyAI | null = null;

function getClient(): AssemblyAI {
  if (!client) {
    client = new AssemblyAI({ apiKey: apiConfig.assemblyai.apiKey });
  }
  return client;
}

// ── Extract Timing ──

export async function extractTiming(videoId: string) {
  const prisma = getPrisma();

  const video = await prisma.video.findUnique({
    where: { id: videoId },
  });

  if (!video) throw new NotFoundError('Video');
  if (video.status !== 'AUDIO_GENERATING') {
    throw new ValidationError('Video must be in AUDIO_GENERATING status to extract timing');
  }
  if (!video.audioFile) {
    throw new ValidationError('Audio file must exist before extracting timing');
  }
  if (video.timingData) {
    throw new ValidationError('Timing data already exists. Use re-extract to replace it');
  }

  return createTimingFromAudio(video.id, video.audioFile, video.language);
}

export async function reExtractTiming(videoId: string) {
  const prisma = getPrisma();

  const video = await prisma.video.findUnique({
    where: { id: videoId },
  });

  if (!video) throw new NotFoundError('Video');
  if (video.status !== 'AUDIO_GENERATING' && video.status !== 'TIMING_EXTRACTING') {
    throw new ValidationError('Video must be in AUDIO_GENERATING or TIMING_EXTRACTING status');
  }
  if (!video.audioFile) {
    throw new ValidationError('Audio file must exist before extracting timing');
  }

  // Reset timing data
  if (video.timingData) {
    await prisma.video.update({
      where: { id: videoId },
      data: { timingData: Prisma.JsonNull, status: 'AUDIO_GENERATING' },
    });
  }

  return createTimingFromAudio(video.id, video.audioFile, video.language);
}

export async function getTiming(videoId: string) {
  const prisma = getPrisma();

  const video = await prisma.video.findUnique({
    where: { id: videoId },
    select: { id: true, timingData: true, audioDuration: true, status: true },
  });

  if (!video) throw new NotFoundError('Video');
  if (!video.timingData) throw new NotFoundError('Timing data');

  return {
    videoId: video.id,
    timingData: video.timingData as unknown as TimingData,
    audioDuration: video.audioDuration,
    status: video.status,
  };
}

// ── Core Logic ──

async function createTimingFromAudio(
  videoId: string,
  audioFile: string,
  language: string,
): Promise<{ videoId: string; timingData: TimingData; audioDuration: number | null; status: string }> {
  const prisma = getPrisma();
  const ai = getClient();

  const lang = LANGUAGES[language as keyof typeof LANGUAGES] ?? LANGUAGES.en;

  logger.info('Starting timing extraction', { videoId, language: lang.assemblyCode });

  // Transcribe with AssemblyAI — SDK handles file upload automatically
  let transcript;
  try {
    transcript = await ai.transcripts.transcribe({
      audio: audioFile,
      language_code: lang.assemblyCode,
      speech_models: ['universal-3-pro', 'universal-2'],
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    logger.error('AssemblyAI transcription failed', { videoId, error: message });
    throw new ExternalServiceError('AssemblyAI', message);
  }

  if (transcript.status === 'error') {
    logger.error('AssemblyAI transcription error', { videoId, error: transcript.error });
    throw new ExternalServiceError('AssemblyAI', transcript.error ?? 'Transcription failed');
  }

  // Extract word-level timestamps (included by default)
  const words: WordTiming[] = (transcript.words ?? []).map((w) => ({
    text: w.text,
    start: w.start,
    end: w.end,
    confidence: w.confidence,
  }));

  // Get sentence-level timestamps
  let sentences: SentenceTiming[] = [];
  try {
    const sentenceResult = await ai.transcripts.sentences(transcript.id);
    sentences = sentenceResult.sentences.map((s) => ({
      text: s.text,
      start: s.start,
      end: s.end,
      words: (s.words ?? []).map((w) => ({
        text: w.text,
        start: w.start,
        end: w.end,
        confidence: w.confidence,
      })),
    }));
  } catch (error) {
    logger.warn('Failed to get sentence timestamps, using words only', { videoId });
  }

  const avgConfidence = words.length > 0
    ? words.reduce((sum, w) => sum + w.confidence, 0) / words.length
    : 0;

  const audioDurationMs = transcript.audio_duration ? transcript.audio_duration * 1000 : 0;

  const timingData: TimingData = {
    words,
    sentences,
    audioDuration: audioDurationMs,
    confidence: Math.round(avgConfidence * 1000) / 1000,
    language: lang.assemblyCode,
  };

  logger.info('Timing extraction complete', {
    videoId,
    words: words.length,
    sentences: sentences.length,
    duration: audioDurationMs,
    confidence: timingData.confidence,
  });

  // Update video with timing data and real audio duration
  const video = await prisma.video.update({
    where: { id: videoId },
    data: {
      timingData: timingData as unknown as Prisma.InputJsonValue,
      audioDuration: transcript.audio_duration ?? undefined,
      status: 'TIMING_EXTRACTING',
    },
  });

  return {
    videoId: video.id,
    timingData,
    audioDuration: video.audioDuration,
    status: video.status,
  };
}
