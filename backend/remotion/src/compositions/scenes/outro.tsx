import React from 'react';
import { AbsoluteFill } from 'remotion';

interface OutroSceneProps {
  channelName: string;
}

export const OutroScene: React.FC<OutroSceneProps> = ({ channelName }) => {
  return (
    <AbsoluteFill style={{ backgroundColor: '#111', justifyContent: 'center', alignItems: 'center' }}>
      <h2 style={{ color: '#fff', fontSize: 48 }}>Subscribe to {channelName}</h2>
    </AbsoluteFill>
  );
};
