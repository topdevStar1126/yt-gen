import React from 'react';
import { AbsoluteFill } from 'remotion';

interface IntroSceneProps {
  title: string;
}

export const IntroScene: React.FC<IntroSceneProps> = ({ title }) => {
  return (
    <AbsoluteFill style={{ backgroundColor: '#111', justifyContent: 'center', alignItems: 'center' }}>
      <h1 style={{ color: '#fff', fontSize: 64 }}>{title}</h1>
    </AbsoluteFill>
  );
};
