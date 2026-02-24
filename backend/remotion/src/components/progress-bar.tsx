import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';

export const ProgressBar: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const progress = (frame / durationInFrames) * 100;

  return (
    <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 4 }}>
      <div
        style={{
          width: `${progress}%`,
          height: '100%',
          backgroundColor: '#ff0000',
        }}
      />
    </div>
  );
};
