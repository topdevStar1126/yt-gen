import { Composition } from 'remotion';
import { MainComposition } from './compositions/main';
import { CompositionData } from './types';

const FALLBACK_PROPS = {
  compositionData: {
    version: 1,
    output: { width: 1920, height: 1080, fps: 30, durationMs: 10000, durationFrames: 300 },
    audio: { file: '', durationMs: 10000 },
    scenes: [],
    subtitles: {
      enabled: false,
      style: {
        fontSize: 32,
        fontFamily: 'Inter, Arial, sans-serif',
        color: '#FFFFFF',
        backgroundColor: 'rgba(0, 0, 0, 0.6)',
        position: 'bottom',
      },
      entries: [],
    },
    metadata: { title: 'Preview', videoId: '', sceneCount: 0, assetCount: 0, composedAt: '' },
  } as CompositionData,
};

export const Root: React.FC = () => {
  return (
    <Composition
      id="MainVideo"
      component={MainComposition as React.FC}
      calculateMetadata={({ props }) => {
        const data = (props as typeof FALLBACK_PROPS).compositionData;
        return {
          fps: data.output.fps,
          width: data.output.width,
          height: data.output.height,
          durationInFrames: data.output.durationFrames,
        };
      }}
      defaultProps={FALLBACK_PROPS}
    />
  );
};
