import fs from 'fs/promises';
import path from 'path';
import { getPrisma } from '../../config/database';
import { apiConfig } from '../../config/apis';
import { LANGUAGES } from '../../config/constants';
import { ensureDir, getStoragePath } from '../../utils/helpers';
import { NotFoundError, ValidationError, ExternalServiceError } from '../../utils/errors';
import { logger } from '../../utils/logger';
import { GenerateAudioInput, TTSResponse } from './types';

// Chirp 3 HD requires v1beta1 endpoint — most realistic Google TTS voices
const TTS_API_URL = 'https://texttospeech.googleapis.com/v1beta1/text:synthesize';
const MAX_BYTES_PER_REQUEST = 5000;

// Chirp 3 HD voices — Google's most realistic generative AI voices.
// They understand context and deliver natural emotion from plain text.
// Fallback to Studio/Neural2 for languages without Chirp 3 HD support.
const DEFAULT_VOICES: Record<string, string> = {
  'en-US': 'en-US-Chirp3-HD-Achird',
  'es-ES': 'es-ES-Chirp3-HD-Achird',
  'fr-FR': 'fr-FR-Chirp3-HD-Achird',
  'de-DE': 'de-DE-Chirp3-HD-Achird',
  'pt-BR': 'pt-BR-Chirp3-HD-Achird',
  'it-IT': 'it-IT-Chirp3-HD-Achird',
  'nl-NL': 'nl-NL-Chirp3-HD-Achird',
  'ja-JP': 'ja-JP-Chirp3-HD-Achird',
  'zh-CN': 'zh-CN-Chirp3-HD-Achird',
  'hi-IN': 'hi-IN-Chirp3-HD-Achird',
  'pl-PL': 'pl-PL-Chirp3-HD-Achird',
  'ru-RU': 'ru-RU-Chirp3-HD-Achird',
  'tr-TR': 'tr-TR-Chirp3-HD-Achird',
  'vi-VN': 'vi-VN-Chirp3-HD-Achird',
  'fi-FI': 'fi-FI-Chirp3-HD-Achird',
  'uk-UA': 'uk-UA-Chirp3-HD-Achird',
};

// ── Generate Audio ──

export async function generateAudio(videoId: string, input?: GenerateAudioInput) {
  const prisma = getPrisma();

  const video = await prisma.video.findUnique({
    where: { id: videoId },
    include: { script: true },
  });

  if (!video) throw new NotFoundError('Video');
  if (video.status !== 'SCRIPTING') {
    throw new ValidationError('Video must be in SCRIPTING status to generate audio');
  }
  if (!video.script) {
    throw new ValidationError('Script must exist before generating audio');
  }
  if (video.audioFile) {
    throw new ValidationError('Audio already exists. Use regenerate to replace it');
  }

  return createAudioFromScript(video.id, video.script.content, video.language, input);
}

export async function regenerateAudio(videoId: string, input?: GenerateAudioInput) {
  const prisma = getPrisma();

  const video = await prisma.video.findUnique({
    where: { id: videoId },
    include: { script: true },
  });

  if (!video) throw new NotFoundError('Video');
  if (video.status !== 'SCRIPTING' && video.status !== 'AUDIO_GENERATING') {
    throw new ValidationError('Video must be in SCRIPTING or AUDIO_GENERATING status to regenerate audio');
  }
  if (!video.script) {
    throw new ValidationError('Script must exist before generating audio');
  }

  // Clean up old audio file
  if (video.audioFile) {
    await fs.unlink(video.audioFile).catch(() => {});
    await prisma.video.update({
      where: { id: videoId },
      data: { audioFile: null, audioDuration: null, status: 'SCRIPTING' },
    });
  }

  return createAudioFromScript(video.id, video.script.content, video.language, input);
}

export async function getAudio(videoId: string) {
  const prisma = getPrisma();

  const video = await prisma.video.findUnique({
    where: { id: videoId },
    select: { id: true, audioFile: true, audioDuration: true, status: true },
  });

  if (!video) throw new NotFoundError('Video');
  if (!video.audioFile) throw new NotFoundError('Audio');

  return {
    videoId: video.id,
    audioFile: video.audioFile,
    audioDuration: video.audioDuration,
    status: video.status,
  };
}

// ── Core Logic ──

async function createAudioFromScript(
  videoId: string,
  scriptContent: string,
  language: string,
  input?: GenerateAudioInput,
) {
  const prisma = getPrisma();

  const lang = LANGUAGES[language as keyof typeof LANGUAGES] ?? LANGUAGES.en;
  const ttsCode = lang.ttsCode;
  const voiceName = input?.voice ?? DEFAULT_VOICES[ttsCode] ?? `${ttsCode}-Chirp3-HD-Achird`;

  // Strip any residual markdown artifacts before TTS
  const cleanedScript = scriptContent
    .replace(/```[\s\S]*?```/g, '')
    .replace(/[`*#_~>]/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  // Split script into chunks within byte limit
  const chunks = splitTextIntoChunks(cleanedScript, MAX_BYTES_PER_REQUEST);

  logger.info('Generating audio', {
    videoId,
    voice: voiceName,
    chunks: chunks.length,
    totalChars: scriptContent.length,
  });

  // Synthesize all chunks in parallel (max 5 concurrent to respect rate limits)
  const CONCURRENCY = 5;
  const audioBuffers: Buffer[] = new Array(chunks.length);

  for (let start = 0; start < chunks.length; start += CONCURRENCY) {
    const batch = chunks.slice(start, start + CONCURRENCY);
    const results = await Promise.all(
      batch.map((chunk) => synthesizeChunk(chunk, ttsCode, voiceName)),
    );
    for (let j = 0; j < results.length; j++) {
      audioBuffers[start + j] = results[j];
    }
    logger.info(`Chunks ${start + 1}-${start + batch.length}/${chunks.length} synthesized`);
  }

  // Concatenate all MP3 buffers
  const fullAudio = Buffer.concat(audioBuffers);

  // Save to storage
  const audioDir = getStoragePath('audio');
  await ensureDir(audioDir);
  const audioPath = path.join(audioDir, `${videoId}.mp3`);
  await fs.writeFile(audioPath, fullAudio);

  // Estimate duration from MP3 bitrate (32kbps default for Google TTS MP3)
  const durationSeconds = (fullAudio.length * 8) / (32 * 1000);

  // Update video — clean up file if DB update fails
  try {
    const video = await prisma.video.update({
      where: { id: videoId },
      data: {
        audioFile: audioPath,
        audioDuration: durationSeconds,
        status: 'AUDIO_GENERATING',
      },
    });

    return {
      videoId: video.id,
      audioFile: video.audioFile,
      audioDuration: video.audioDuration,
      status: video.status,
    };
  } catch (error) {
    await fs.unlink(audioPath).catch(() => {});
    throw error;
  }
}

// ── TTS API Call ──

// Chirp 3 HD uses plain text only (no SSML) — the model handles emotion,
// pauses, intonation, and pacing naturally from the text content itself.
async function synthesizeChunk(
  text: string,
  languageCode: string,
  voiceName: string,
): Promise<Buffer> {
  const requestBody = {
    input: { text },
    voice: {
      languageCode,
      name: voiceName,
    },
    audioConfig: {
      audioEncoding: 'MP3' as const,
      sampleRateHertz: 24000,
    },
  };

  const apiKey = apiConfig.tts.apiKey;
  if (!apiKey) {
    throw new ExternalServiceError('Google TTS', 'GOOGLE_TTS_API_KEY is not configured');
  }

  const response = await fetch(`${TTS_API_URL}?key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(requestBody),
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => null) as Record<string, unknown> | null;
    const errorObj = errorBody?.error as Record<string, unknown> | undefined;
    const message = (errorObj?.message as string) ?? `HTTP ${response.status}`;
    logger.error('Google TTS API error', { status: response.status, message });
    throw new ExternalServiceError('Google TTS', message);
  }

  const data = (await response.json()) as TTSResponse;
  return Buffer.from(data.audioContent, 'base64');
}

// ── Text Chunking ──

function splitTextIntoChunks(text: string, maxBytes: number): string[] {
  const byteLength = Buffer.byteLength(text, 'utf-8');
  if (byteLength <= maxBytes) return [text];

  const chunks: string[] = [];
  const paragraphs = text.split(/\n\n+/);
  let current = '';

  for (const paragraph of paragraphs) {
    const combined = current ? `${current}\n\n${paragraph}` : paragraph;

    if (Buffer.byteLength(combined, 'utf-8') <= maxBytes) {
      current = combined;
    } else {
      // Push current chunk if it has content
      if (current) chunks.push(current);

      // If single paragraph exceeds limit, split by sentences
      if (Buffer.byteLength(paragraph, 'utf-8') > maxBytes) {
        chunks.push(...splitBySentences(paragraph, maxBytes));
        current = '';
      } else {
        current = paragraph;
      }
    }
  }

  if (current) chunks.push(current);
  return chunks;
}

function splitBySentences(text: string, maxBytes: number): string[] {
  const chunks: string[] = [];
  const sentences = text.match(/[^.!?]+[.!?]+[\s]*/g) ?? [text];
  let current = '';

  for (const sentence of sentences) {
    const combined = current + sentence;
    if (Buffer.byteLength(combined, 'utf-8') <= maxBytes) {
      current = combined;
    } else {
      if (current) chunks.push(current.trim());
      current = sentence;
    }
  }

  if (current) chunks.push(current.trim());
  return chunks;
}
