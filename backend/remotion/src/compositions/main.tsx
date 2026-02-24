import React from 'react';
import { AbsoluteFill } from 'remotion';

interface MainCompositionProps {
  compositionData: Record<string, unknown>;
}

export const MainComposition: React.FC<MainCompositionProps> = ({ compositionData }) => {
  return (
    <AbsoluteFill style={{ backgroundColor: '#000' }}>
      {/* TODO: Compose scenes from compositionData */}
    </AbsoluteFill>
  );
};
