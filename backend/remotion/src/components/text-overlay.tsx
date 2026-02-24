import React from 'react';

interface TextOverlayProps {
  text: string;
  fontSize?: number;
  color?: string;
}

export const TextOverlay: React.FC<TextOverlayProps> = ({
  text,
  fontSize = 36,
  color = '#ffffff',
}) => {
  return (
    <div style={{ fontSize, color, textShadow: '2px 2px 4px rgba(0,0,0,0.8)' }}>
      {text}
    </div>
  );
};
