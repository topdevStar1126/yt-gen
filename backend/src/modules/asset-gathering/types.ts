import { z } from 'zod';

// ── Validation Schemas ──

export const videoIdSchema = z.object({
  params: z.object({ videoId: z.string().min(1) }),
});

export const gatherAssetsSchema = z.object({
  params: z.object({ videoId: z.string().min(1) }),
  body: z.object({
    orientation: z.enum(['landscape', 'portrait', 'square']).optional(),
    perSegment: z.number().min(1).max(5).optional(), // assets per segment (default: 1)
  }).optional(),
});

// ── Input/Output Types ──

export interface GatherAssetsInput {
  orientation?: 'landscape' | 'portrait' | 'square';
  perSegment?: number;
}

export interface AssetResult {
  id: string;
  videoId: string;
  type: string;
  source: string;
  sourceId: string;
  url: string;
  startTime: number | null;
  endTime: number | null;
  metadata: AssetMetadata;
}

export interface AssetMetadata {
  width: number;
  height: number;
  duration?: number; // video duration in seconds
  photographer?: string;
  photographerUrl?: string;
  thumbnail?: string;
  alt?: string;
  pexelsUrl?: string;
  localFile?: string; // local path for downloaded video files
}

// ── Pexels Photo API Types ──

export interface PexelsPhotoSrc {
  original: string;
  large2x: string;
  large: string;
  medium: string;
  landscape: string;
}

export interface PexelsPhoto {
  id: number;
  width: number;
  height: number;
  url: string;
  photographer: string;
  photographer_url: string;
  alt: string;
  src: PexelsPhotoSrc;
}

export interface PexelsPhotoSearchResponse {
  page: number;
  per_page: number;
  total_results: number;
  photos: PexelsPhoto[];
}

// ── Pexels Video API Types ──

export interface PexelsVideoFile {
  id: number;
  quality: string;
  file_type: string;
  width: number;
  height: number;
  link: string;
}

export interface PexelsVideo {
  id: number;
  width: number;
  height: number;
  duration: number; // seconds
  url: string;
  user: { name: string; url: string };
  video_files: PexelsVideoFile[];
  image: string; // thumbnail
}

export interface PexelsVideoSearchResponse {
  page: number;
  per_page: number;
  total_results: number;
  videos: PexelsVideo[];
}
