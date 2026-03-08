// Mirrors backend CompositionData types for Remotion rendering

export interface KenBurnsEffect {
  startScale: number; // e.g. 1.0
  endScale: number; // e.g. 1.15
  startX: number; // translateX % (-5 to 5)
  startY: number; // translateY % (-5 to 5)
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

export interface MainVideoProps {
  compositionData: CompositionData;
}
