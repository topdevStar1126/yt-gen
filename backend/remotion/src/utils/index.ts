export function msToFrames(ms: number, fps: number): number {
  return Math.round((ms / 1000) * fps);
}

export function secondsToFrames(seconds: number, fps = 30): number {
  return Math.round(seconds * fps);
}

export function framesToSeconds(frames: number, fps = 30): number {
  return frames / fps;
}
