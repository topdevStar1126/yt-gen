import { Prisma } from '@prisma/client';
import path from 'path';
import { createWriteStream } from 'fs';
import { pipeline } from 'stream/promises';
import { Readable } from 'stream';
import { getPrisma } from '../../config/database';
import { apiConfig } from '../../config/apis';
import { NotFoundError, ValidationError, ExternalServiceError } from '../../utils/errors';
import { logger } from '../../utils/logger';
import { ensureDir, getStoragePath } from '../../utils/helpers';
import {
  GatherAssetsInput,
  AssetResult,
  AssetMetadata,
  PexelsPhoto,
  PexelsPhotoSearchResponse,
  PexelsVideo,
  PexelsVideoFile,
  PexelsVideoSearchResponse,
} from './types';
import { TimingData } from '../timing-extraction/types';

// ── Constants ──

const PEXELS_PHOTO_URL = 'https://api.pexels.com/v1/search';
const PEXELS_VIDEO_URL = 'https://api.pexels.com/videos/search';
const RESULTS_PER_PAGE = 15;
const SEGMENT_DURATION_MS = 5000; // 5 seconds per visual segment
const VIDEO_MIN_DURATION = 3; // minimum video duration in seconds
const VIDEO_MAX_DURATION = 30; // maximum video duration in seconds
const VIDEO_DOWNLOAD_TIMEOUT = 30000; // 30s download timeout

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could',
  'should', 'may', 'might', 'must', 'shall', 'can', 'need', 'dare',
  'to', 'of', 'in', 'for', 'on', 'with', 'at', 'by', 'from', 'up',
  'about', 'into', 'through', 'during', 'before', 'after', 'above',
  'below', 'between', 'out', 'off', 'over', 'under', 'again', 'then',
  'once', 'here', 'there', 'when', 'where', 'why', 'how', 'all',
  'each', 'every', 'both', 'few', 'more', 'most', 'other', 'some',
  'such', 'no', 'nor', 'not', 'only', 'own', 'same', 'so', 'than',
  'too', 'very', 'just', 'because', 'as', 'until', 'while', 'if',
  'or', 'and', 'but', 'yet', 'this', 'that', 'these', 'those',
  'i', 'me', 'my', 'myself', 'we', 'our', 'you', 'your', 'he',
  'him', 'his', 'she', 'her', 'it', 'its', 'they', 'them', 'their',
  'what', 'which', 'who', 'whom', 'also', 'like', 'well', 'back',
  'even', 'still', 'way', 'take', 'come', 'make', 'know', 'get',
  'go', 'say', 'think', 'look', 'give', 'use', 'find', 'tell',
  'really', 'actually', 'thing', 'things', 'something', 'anything',
  'right', 'now', 'going', 'want', 'let', 'much', 'many',
]);

// ── Gather Assets ──

export async function gatherAssets(videoId: string, input?: GatherAssetsInput) {
  const prisma = getPrisma();

  const video = await prisma.video.findUnique({
    where: { id: videoId },
    include: { script: true },
  });

  if (!video) throw new NotFoundError('Video');
  if (video.status !== 'TIMING_EXTRACTING') {
    throw new ValidationError('Video must be in TIMING_EXTRACTING status to gather assets');
  }
  if (!video.timingData) {
    throw new ValidationError('Timing data must exist before gathering assets');
  }
  if (!video.script) {
    throw new ValidationError('Script must exist before gathering assets');
  }

  // Check if assets already exist
  const existingAssets = await prisma.asset.count({ where: { videoId } });
  if (existingAssets > 0) {
    throw new ValidationError('Assets already exist. Use re-gather to replace them');
  }

  return createAssetsFromTiming(video.id, video.timingData as unknown as TimingData, video.script.content, input);
}

export async function reGatherAssets(videoId: string, input?: GatherAssetsInput) {
  const prisma = getPrisma();

  const video = await prisma.video.findUnique({
    where: { id: videoId },
    include: { script: true },
  });

  if (!video) throw new NotFoundError('Video');
  const allowed = ['TIMING_EXTRACTING', 'ASSET_GATHERING', 'COMPOSING', 'RENDERING', 'FAILED'];
  if (!allowed.includes(video.status)) {
    throw new ValidationError(`Video must be in ${allowed.join(' or ')} status`);
  }
  if (!video.timingData || !video.script) {
    throw new ValidationError('Timing data and script must exist before gathering assets');
  }

  // Delete existing assets
  await prisma.asset.deleteMany({ where: { videoId } });

  // Reset status
  if (video.status === 'ASSET_GATHERING') {
    await prisma.video.update({
      where: { id: videoId },
      data: { status: 'TIMING_EXTRACTING' },
    });
  }

  return createAssetsFromTiming(video.id, video.timingData as unknown as TimingData, video.script.content, input);
}

export async function getAssets(videoId: string) {
  const prisma = getPrisma();

  const video = await prisma.video.findUnique({
    where: { id: videoId },
    select: { id: true, status: true, assets: { orderBy: { startTime: 'asc' } } },
  });

  if (!video) throw new NotFoundError('Video');
  if (video.assets.length === 0) throw new NotFoundError('Assets');

  return {
    videoId: video.id,
    status: video.status,
    count: video.assets.length,
    assets: video.assets.map((a) => ({
      id: a.id,
      videoId: a.videoId,
      type: a.type,
      source: a.source,
      sourceId: a.sourceId,
      url: a.url,
      startTime: a.startTime,
      endTime: a.endTime,
      metadata: a.metadata as unknown as AssetMetadata,
    })),
  };
}

// ── Core Logic ──

async function createAssetsFromTiming(
  videoId: string,
  timingData: TimingData,
  scriptContent: string,
  input?: GatherAssetsInput,
) {
  const prisma = getPrisma();
  const orientation = input?.orientation ?? 'landscape';
  const perSegment = input?.perSegment ?? 1;

  logger.info('Starting asset gathering', { videoId, orientation });

  // Ensure video download directory exists
  const videoDir = getStoragePath('videos', videoId);
  await ensureDir(videoDir);

  // Build visual segments from timing data
  const segments = buildSegments(timingData, scriptContent);

  logger.info('Built visual segments', { videoId, count: segments.length });

  // Search Pexels for each segment — prefer videos, fall back to photos
  const assets: Omit<AssetResult, 'id'>[] = [];
  const usedSourceIds = new Set<string>();

  for (const segment of segments) {
    const segmentAssets = await searchForSegment(segment, orientation, perSegment, usedSourceIds, videoDir);
    assets.push(...segmentAssets.map((a) => ({ ...a, videoId })));
  }

  if (assets.length === 0) {
    logger.warn('No assets found for any segment', { videoId });
    throw new ExternalServiceError('Pexels', 'No assets found for the video content');
  }

  // Save all assets + update status in a single transaction
  const [, video] = await prisma.$transaction([
    prisma.asset.createMany({
      data: assets.map((asset) => ({
        videoId,
        type: asset.type,
        source: asset.source,
        sourceId: asset.sourceId,
        url: asset.url,
        startTime: asset.startTime,
        endTime: asset.endTime,
        metadata: asset.metadata as unknown as Prisma.InputJsonValue,
      })),
    }),
    prisma.video.update({
      where: { id: videoId },
      data: { status: 'ASSET_GATHERING' },
      include: { assets: { orderBy: { startTime: 'asc' } } },
    }),
  ]);

  const videoCount = video.assets.filter((a) => a.type === 'video').length;
  const imageCount = video.assets.filter((a) => a.type === 'image').length;
  logger.info('Asset gathering complete', { videoId, total: video.assets.length, videos: videoCount, images: imageCount });

  return {
    videoId,
    status: 'ASSET_GATHERING',
    count: video.assets.length,
    assets: video.assets.map((a) => ({
      id: a.id,
      videoId: a.videoId,
      type: a.type,
      source: a.source,
      sourceId: a.sourceId,
      url: a.url,
      startTime: a.startTime,
      endTime: a.endTime,
      metadata: a.metadata as unknown as AssetMetadata,
    })),
  };
}

// ── Segment Builder ──

interface VisualSegment {
  startTime: number;
  endTime: number;
  keywords: string[];
}

function buildSegments(timingData: TimingData, scriptContent: string): VisualSegment[] {
  const totalDuration = timingData.audioDuration;
  const segments: VisualSegment[] = [];

  if (timingData.sentences.length > 0) {
    // Group sentences into ~5-second visual segments
    let currentSegment: VisualSegment | null = null;

    for (const sentence of timingData.sentences) {
      if (!currentSegment || sentence.start - currentSegment.startTime >= SEGMENT_DURATION_MS) {
        if (currentSegment) segments.push(currentSegment);
        currentSegment = {
          startTime: sentence.start,
          endTime: sentence.end,
          keywords: extractKeywords(sentence.text),
        };
      } else {
        currentSegment.endTime = sentence.end;
        const newKw = extractKeywords(sentence.text);
        currentSegment.keywords = [...new Set([...currentSegment.keywords, ...newKw])].slice(0, 5);
      }
    }
    if (currentSegment) segments.push(currentSegment);
  } else {
    // Fallback: split by fixed intervals
    const segmentCount = Math.max(1, Math.ceil(totalDuration / SEGMENT_DURATION_MS));
    const allKeywords = extractKeywords(scriptContent);

    for (let i = 0; i < segmentCount; i++) {
      const start = i * SEGMENT_DURATION_MS;
      const end = Math.min((i + 1) * SEGMENT_DURATION_MS, totalDuration);
      const kwStart = (i * 2) % Math.max(allKeywords.length, 1);
      const kw = allKeywords.slice(kwStart, kwStart + 3);
      segments.push({ startTime: start, endTime: end, keywords: kw.length > 0 ? kw : allKeywords.slice(0, 3) });
    }
  }

  return segments;
}

function extractKeywords(text: string): string[] {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));

  return [...new Set(words)].slice(0, 5);
}

// ── Pexels Search ──

async function searchForSegment(
  segment: VisualSegment,
  orientation: string,
  perSegment: number,
  usedIds: Set<string>,
  videoDir: string,
): Promise<Omit<AssetResult, 'id' | 'videoId'>[]> {
  const query = segment.keywords.join(' ');
  if (!query) return [];

  // Try videos first
  const videoResults = await searchAndDownloadVideos(query, orientation, segment, usedIds, videoDir, perSegment);
  if (videoResults.length >= perSegment) return videoResults;

  // Fill remaining with photos
  const remaining = perSegment - videoResults.length;
  const photoResults = await searchPhotos(query, orientation, segment, usedIds, remaining);

  return [...videoResults, ...photoResults];
}

// ── Pexels Video Search + Download ──

async function searchAndDownloadVideos(
  query: string,
  orientation: string,
  segment: VisualSegment,
  usedIds: Set<string>,
  videoDir: string,
  maxResults: number,
): Promise<Omit<AssetResult, 'id' | 'videoId'>[]> {
  const videos = await searchPexelsVideos(query, orientation);
  const results: Omit<AssetResult, 'id' | 'videoId'>[] = [];

  for (const video of videos) {
    if (results.length >= maxResults) break;

    const sourceId = `pexels-video-${video.id}`;
    if (usedIds.has(sourceId)) continue;

    // Filter by duration
    if (video.duration < VIDEO_MIN_DURATION || video.duration > VIDEO_MAX_DURATION) continue;

    // Pick the best video file (HD, mp4)
    const bestFile = pickBestVideoFile(video.video_files);
    if (!bestFile) continue;

    // Download video to local disk
    const localPath = path.join(videoDir, `${video.id}.mp4`);
    const downloaded = await downloadFile(bestFile.link, localPath);
    if (!downloaded) continue;

    usedIds.add(sourceId);
    results.push({
      type: 'video',
      source: 'pexels',
      sourceId,
      url: localPath, // local file path — will be converted to HTTP URL at render time
      startTime: segment.startTime,
      endTime: segment.endTime,
      metadata: {
        width: bestFile.width,
        height: bestFile.height,
        duration: video.duration,
        photographer: video.user.name,
        photographerUrl: video.user.url,
        thumbnail: video.image,
        pexelsUrl: video.url,
        localFile: localPath,
      },
    });
  }

  return results;
}

function pickBestVideoFile(files: PexelsVideoFile[]): PexelsVideoFile | null {
  // Prefer HD mp4 files, then by resolution
  const mp4Files = files
    .filter((f) => f.file_type === 'video/mp4' && f.width >= 1280)
    .sort((a, b) => {
      // Prefer HD (1280) over 4K (3840) to keep file size reasonable
      const aScore = a.width >= 1920 ? 2 : a.width >= 1280 ? 1 : 0;
      const bScore = b.width >= 1920 ? 2 : b.width >= 1280 ? 1 : 0;
      if (bScore !== aScore) return bScore - aScore;
      return b.width - a.width;
    });

  return mp4Files[0] ?? null;
}

async function downloadFile(url: string, localPath: string): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), VIDEO_DOWNLOAD_TIMEOUT);

    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(timeout);

    if (!response.ok || !response.body) {
      logger.warn('Video download failed', { url, status: response.status });
      return false;
    }

    const nodeStream = Readable.fromWeb(response.body as any);
    await pipeline(nodeStream, createWriteStream(localPath));

    logger.debug('Video downloaded', { url, localPath });
    return true;
  } catch (error) {
    logger.warn('Video download error', { url, error: (error as Error).message });
    return false;
  }
}

async function searchPexelsVideos(query: string, orientation: string): Promise<PexelsVideo[]> {
  const params = new URLSearchParams({
    query,
    orientation,
    per_page: String(RESULTS_PER_PAGE),
    size: 'medium',
  });

  try {
    const response = await fetch(`${PEXELS_VIDEO_URL}?${params}`, {
      headers: { Authorization: apiConfig.pexels.apiKey },
    });

    if (!response.ok) {
      const text = await response.text().catch(() => '');
      logger.warn('Pexels video search failed', { status: response.status, query, error: text });
      return [];
    }

    const data = (await response.json()) as PexelsVideoSearchResponse;
    return data.videos ?? [];
  } catch (error) {
    logger.warn('Pexels video search error', { query, error: (error as Error).message });
    return [];
  }
}

// ── Pexels Photo Search (fallback) ──

async function searchPhotos(
  query: string,
  orientation: string,
  segment: VisualSegment,
  usedIds: Set<string>,
  maxResults: number,
): Promise<Omit<AssetResult, 'id' | 'videoId'>[]> {
  const photos = await searchPexelsPhotos(query, orientation);
  const results: Omit<AssetResult, 'id' | 'videoId'>[] = [];

  for (const photo of photos) {
    if (results.length >= maxResults) break;

    const sourceId = `pexels-photo-${photo.id}`;
    if (usedIds.has(sourceId)) continue;

    usedIds.add(sourceId);
    results.push({
      type: 'image',
      source: 'pexels',
      sourceId,
      url: photo.src.large2x,
      startTime: segment.startTime,
      endTime: segment.endTime,
      metadata: {
        width: photo.width,
        height: photo.height,
        photographer: photo.photographer,
        photographerUrl: photo.photographer_url,
        thumbnail: photo.src.medium,
        alt: photo.alt,
        pexelsUrl: photo.url,
      },
    });
  }

  return results;
}

async function searchPexelsPhotos(
  query: string,
  orientation: string,
): Promise<PexelsPhoto[]> {
  const params = new URLSearchParams({
    query,
    orientation,
    per_page: String(RESULTS_PER_PAGE),
    size: 'large',
  });

  try {
    const response = await fetch(`${PEXELS_PHOTO_URL}?${params}`, {
      headers: { Authorization: apiConfig.pexels.apiKey },
    });

    if (!response.ok) {
      const text = await response.text().catch(() => '');
      logger.warn('Pexels photo search failed', { status: response.status, query, error: text });
      return [];
    }

    const data = (await response.json()) as PexelsPhotoSearchResponse;
    return data.photos ?? [];
  } catch (error) {
    logger.warn('Pexels photo search error', { query, error: (error as Error).message });
    return [];
  }
}
