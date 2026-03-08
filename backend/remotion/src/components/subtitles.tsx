import React from 'react';
import { useCurrentFrame, useVideoConfig, interpolate } from 'remotion';
import { CompositionSubtitle, SubtitleStyle } from '../types';

interface SubtitlesProps {
  entries: CompositionSubtitle[];
  style: SubtitleStyle;
}

const POSITION_STYLES: Record<string, React.CSSProperties> = {
  top: { top: 60, left: 0, right: 0 },
  center: { top: '50%', left: 0, right: 0, transform: 'translateY(-50%)' },
  bottom: { bottom: 80, left: 0, right: 0 },
};

export const Subtitles: React.FC<SubtitlesProps> = ({ entries, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentTimeMs = (frame / fps) * 1000;

  // Find active subtitle entry
  const activeEntry = entries.find(
    (e) => currentTimeMs >= e.startTime && currentTimeMs <= e.endTime,
  );

  if (!activeEntry) return null;

  // Slide-up + fade-in entrance for the subtitle group
  const entryStartFrame = Math.round((activeEntry.startTime / 1000) * fps);
  const localFrame = frame - entryStartFrame;

  const slideUp = interpolate(localFrame, [0, 8], [20, 0], {
    extrapolateRight: 'clamp',
    extrapolateLeft: 'clamp',
  });

  const fadeIn = interpolate(localFrame, [0, 6], [0, 1], {
    extrapolateRight: 'clamp',
    extrapolateLeft: 'clamp',
  });

  return (
    <div
      style={{
        position: 'absolute',
        display: 'flex',
        justifyContent: 'center',
        ...POSITION_STYLES[style.position],
      }}
    >
      <div
        style={{
          backgroundColor: style.backgroundColor,
          padding: '14px 28px',
          borderRadius: 10,
          maxWidth: '80%',
          textAlign: 'center',
          opacity: fadeIn,
          transform: `translateY(${slideUp}px)`,
          boxShadow: '0 4px 20px rgba(0, 0, 0, 0.3)',
        }}
      >
        {activeEntry.words.map((word, i) => {
          const isActive = currentTimeMs >= word.start && currentTimeMs <= word.end;
          const isPast = currentTimeMs > word.end;

          // Pop-in scale for the active word
          const wordStartFrame = Math.round((word.start / 1000) * fps);
          const wordLocalFrame = frame - wordStartFrame;
          const popScale = isActive
            ? interpolate(wordLocalFrame, [0, 3, 6], [1.15, 1.05, 1.0], {
                extrapolateRight: 'clamp',
                extrapolateLeft: 'clamp',
              })
            : 1;

          return (
            <span
              key={i}
              style={{
                fontSize: style.fontSize,
                fontFamily: style.fontFamily,
                fontWeight: 700,
                display: 'inline-block',
                transform: `scale(${popScale})`,
                color: isActive
                  ? style.color
                  : isPast
                    ? 'rgba(255, 255, 255, 0.85)'
                    : 'rgba(255, 255, 255, 0.45)',
                textShadow: isActive
                  ? '0 0 12px rgba(255, 255, 255, 0.5), 0 2px 4px rgba(0, 0, 0, 0.5)'
                  : '0 1px 3px rgba(0, 0, 0, 0.4)',
                transition: 'color 0.1s',
                marginRight: i < activeEntry.words.length - 1 ? '0.3em' : 0,
              }}
            >
              {word.text}
            </span>
          );
        })}
      </div>
    </div>
  );
};
