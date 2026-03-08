import React from 'react';
import { AbsoluteFill, Img, OffthreadVideo, useCurrentFrame, useVideoConfig, interpolate } from 'remotion';
import { CompositionScene } from '../types';
import { msToFrames } from '../utils';

interface SceneProps {
  scene: CompositionScene;
  fps: number;
}

export const Scene: React.FC<SceneProps> = ({ scene, fps }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const { transition, asset, kenBurns } = scene;

  // Fade-in transition
  let opacity = 1;
  if (transition.type !== 'none' && transition.duration > 0) {
    const transitionFrames = msToFrames(transition.duration, fps);
    opacity = interpolate(frame, [0, transitionFrames], [0, 1], {
      extrapolateRight: 'clamp',
      extrapolateLeft: 'clamp',
    });
  }

  // Ken Burns — smooth pan + zoom over the scene duration (images only)
  const isVideo = asset.type === 'video';
  const sceneDurationFrames = msToFrames(scene.duration, fps) || durationInFrames;
  const progress = interpolate(frame, [0, sceneDurationFrames], [0, 1], {
    extrapolateRight: 'clamp',
    extrapolateLeft: 'clamp',
  });

  const scale = isVideo ? 1 : interpolate(progress, [0, 1], [kenBurns.startScale, kenBurns.endScale]);
  const translateX = isVideo ? 0 : interpolate(progress, [0, 1], [kenBurns.startX, kenBurns.endX]);
  const translateY = isVideo ? 0 : interpolate(progress, [0, 1], [kenBurns.startY, kenBurns.endY]);

  const mediaStyle: React.CSSProperties = {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    transform: isVideo ? undefined : `scale(${scale}) translate(${translateX}%, ${translateY}%)`,
    willChange: isVideo ? undefined : 'transform',
  };

  return (
    <AbsoluteFill style={{ opacity, overflow: 'hidden' }}>
      {asset.url ? (
        isVideo ? (
          <OffthreadVideo src={asset.url} style={mediaStyle} muted />
        ) : (
          <Img src={asset.url} style={mediaStyle} />
        )
      ) : (
        <AbsoluteFill style={{ backgroundColor: '#111' }} />
      )}
    </AbsoluteFill>
  );
};
