import React from 'react';
import { AbsoluteFill } from 'remotion';

interface ContentSceneProps {
  text: string;
  backgroundUrl?: string;
}

export const ContentScene: React.FC<ContentSceneProps> = ({ text }) => {
  return (
    <AbsoluteFill style={{ backgroundColor: '#000' }}>
      {/* TODO: Background video + text overlay */}
      <div style={{ position: 'absolute', bottom: 100, left: 60, right: 60 }}>
        <p style={{ color: '#fff', fontSize: 36 }}>{text}</p>
      </div>
    </AbsoluteFill>
  );
};
