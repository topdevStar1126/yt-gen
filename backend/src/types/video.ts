export type VideoLength = 'SHORT' | 'MEDIUM' | 'STANDARD' | 'LONG' | 'EXTENDED';

export type SupportedLanguage =
  | 'en' | 'es' | 'fr' | 'de' | 'pt-br' | 'it' | 'nl'
  | 'ja' | 'zh' | 'hi' | 'pl' | 'ru' | 'tr'
  | 'vi' | 'fi' | 'uk';

export type VideoStatus =
  | 'PLANNING'
  | 'SCRIPTING'
  | 'AUDIO_GENERATING'
  | 'TIMING_EXTRACTING'
  | 'ASSET_GATHERING'
  | 'COMPOSING'
  | 'RENDERING'
  | 'OPTIMIZING'
  | 'UPLOADING'
  | 'PUBLISHED'
  | 'FAILED';

export type PipelineStep =
  | 'CONTENT_PLANNING'
  | 'SCRIPT_GENERATION'
  | 'AUDIO_GENERATION'
  | 'TIMING_EXTRACTION'
  | 'ASSET_GATHERING'
  | 'COMPOSITION'
  | 'RENDERING'
  | 'OPTIMIZATION'
  | 'UPLOAD'
  | 'MONITORING';

export interface ScriptSection {
  title: string;
  content: string;
  duration: number; // seconds
}

export interface TimingWord {
  text: string;
  start: number;
  end: number;
  confidence: number;
}

export interface AssetRef {
  type: 'video' | 'image' | 'music';
  source: string;
  sourceId: string;
  url: string;
  localPath?: string;
  startTime?: number;
  endTime?: number;
}

export interface CompositionScene {
  type: 'intro' | 'content' | 'outro';
  startFrame: number;
  durationFrames: number;
  text?: string;
  backgroundAsset?: AssetRef;
  audioSegment?: { start: number; end: number };
}
