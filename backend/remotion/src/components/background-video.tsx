import React from 'react';
import { Video, AbsoluteFill } from 'remotion';

interface BackgroundVideoProps {
  src: string;
}

export const BackgroundVideo: React.FC<BackgroundVideoProps> = ({ src }) => {
  return (
    <AbsoluteFill>
      <Video src={src} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
    </AbsoluteFill>
  );
};
