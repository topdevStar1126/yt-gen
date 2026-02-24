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

// Intersection of Gemini + Google TTS + AssemblyAI supported languages
export const LANGUAGES = {
  en: { label: 'English', ttsCode: 'en-US', assemblyCode: 'en' },
  es: { label: 'Spanish', ttsCode: 'es-ES', assemblyCode: 'es' },
  fr: { label: 'French', ttsCode: 'fr-FR', assemblyCode: 'fr' },
  de: { label: 'German', ttsCode: 'de-DE', assemblyCode: 'de' },
  'pt-br': { label: 'Portuguese (Brazil)', ttsCode: 'pt-BR', assemblyCode: 'pt' },
  it: { label: 'Italian', ttsCode: 'it-IT', assemblyCode: 'it' },
  nl: { label: 'Dutch', ttsCode: 'nl-NL', assemblyCode: 'nl' },
  ja: { label: 'Japanese', ttsCode: 'ja-JP', assemblyCode: 'ja' },
  zh: { label: 'Chinese', ttsCode: 'zh-CN', assemblyCode: 'zh' },
  hi: { label: 'Hindi', ttsCode: 'hi-IN', assemblyCode: 'hi' },
  pl: { label: 'Polish', ttsCode: 'pl-PL', assemblyCode: 'pl' },
  ru: { label: 'Russian', ttsCode: 'ru-RU', assemblyCode: 'ru' },
  tr: { label: 'Turkish', ttsCode: 'tr-TR', assemblyCode: 'tr' },
  vi: { label: 'Vietnamese', ttsCode: 'vi-VN', assemblyCode: 'vi' },
  fi: { label: 'Finnish', ttsCode: 'fi-FI', assemblyCode: 'fi' },
  uk: { label: 'Ukrainian', ttsCode: 'uk-UA', assemblyCode: 'uk' },
} as const;

export const SUPPORTED_LANG_CODES = Object.keys(LANGUAGES) as (keyof typeof LANGUAGES)[];

export const STORAGE_PATH = process.env.STORAGE_PATH || './storage';
