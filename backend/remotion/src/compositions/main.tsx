import React from 'react';
import { AbsoluteFill, Audio, Sequence, useVideoConfig, useCurrentFrame, interpolate } from 'remotion';
import { MainVideoProps, CompositionScene } from '../types';
import { Scene } from '../components/scene';
import { Subtitles } from '../components/subtitles';
import { msToFrames } from '../utils';

export const MainComposition: React.FC<MainVideoProps> = ({ compositionData }) => {
  const { fps } = useVideoConfig();
  const { scenes, audio, subtitles } = compositionData;

  return (
    <AbsoluteFill style={{ backgroundColor: '#000' }}>
      {/* Scenes layer with cross-fade overlap */}
      {scenes.map((scene, i) => {
        const from = msToFrames(scene.startTime, fps);
        const duration = msToFrames(scene.duration, fps);

        // Cross-fade: extend this scene to overlap with the next scene's fade-in
        const nextScene = scenes[i + 1];
        let overlapFrames = 0;
        if (nextScene && nextScene.transition.type === 'crossfade' && nextScene.transition.duration > 0) {
          overlapFrames = msToFrames(nextScene.transition.duration, fps);
        }

        return (
          <Sequence key={scene.index} from={from} durationInFrames={Math.max(duration + overlapFrames, 1)}>
            <SceneWithCrossFade
              scene={scene}
              fps={fps}
              sceneDuration={duration}
              overlapFrames={overlapFrames}
            />
          </Sequence>
        );
      })}

      {/* Cinematic vignette overlay */}
      <AbsoluteFill
        style={{
          background: 'radial-gradient(ellipse at center, transparent 50%, rgba(0,0,0,0.4) 100%)',
          pointerEvents: 'none',
        }}
      />

      {/* Audio track */}
      {audio.file && <Audio src={audio.file} />}

      {/* Subtitles overlay */}
      {subtitles.enabled && subtitles.entries.length > 0 && (
        <Subtitles entries={subtitles.entries} style={subtitles.style} />
      )}
    </AbsoluteFill>
  );
};

// Wraps a scene with cross-fade out at the tail end
const SceneWithCrossFade: React.FC<{
  scene: CompositionScene;
  fps: number;
  sceneDuration: number;
  overlapFrames: number;
}> = ({ scene, fps, sceneDuration, overlapFrames }) => {
  const frame = useCurrentFrame();

  // Fade out during overlap region at the end
  let opacity = 1;
  if (overlapFrames > 0 && sceneDuration > 0) {
    opacity = interpolate(
      frame,
      [sceneDuration, sceneDuration + overlapFrames],
      [1, 0],
      { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
    );
  }

  return (
    <AbsoluteFill style={{ opacity }}>
      <Scene scene={scene} fps={fps} />
    </AbsoluteFill>
  );
};
