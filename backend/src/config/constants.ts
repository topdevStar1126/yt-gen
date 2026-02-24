export const VIDEO_LENGTHS = {
  SHORT: { min: 2, max: 3, label: 'News/Quick Tips', frequency: 'daily' },
  MEDIUM: { min: 5, max: 7, label: 'Entertainment', frequency: '1-2x daily' },
  STANDARD: { min: 8, max: 12, label: 'Tech/Business', frequency: 'daily' },
  LONG: { min: 12, max: 18, label: 'Philosophy/Deep Dives', frequency: '3-5x/week' },
  EXTENDED: { min: 20, max: 30, label: 'Courses/Tutorials', frequency: '1-2x/week' },
} as const;

export const PIPELINE_STEPS = [
  'CONTENT_PLANNING',
  'SCRIPT_GENERATION',
  'AUDIO_GENERATION',
  'TIMING_EXTRACTION',
  'ASSET_GATHERING',
  'COMPOSITION',
  'RENDERING',
  'OPTIMIZATION',
  'UPLOAD',
  'MONITORING',
] as const;

export const NICHES = [
  'tech',
  'business',
  'news',
  'entertainment',
  'philosophy',
  'science',
  'education',
  'tutorial',
  'lifestyle',
  'finance',
] as const;

export const STORAGE_PATH = process.env.STORAGE_PATH || './storage';
