import path from 'path';
import fs from 'fs/promises';
import { STORAGE_PATH } from '../config/constants';

export async function ensureDir(dirPath: string): Promise<void> {
  await fs.mkdir(dirPath, { recursive: true });
}

export function getStoragePath(...segments: string[]): string {
  return path.join(STORAGE_PATH, ...segments);
}

export function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function estimateWordCount(durationMinutes: number, wpm = 150): number {
  return Math.round(durationMinutes * wpm);
}
