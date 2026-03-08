import path from 'path';
import { getPrisma } from '../../config/database';
import { NotFoundError, ValidationError } from '../../utils/errors';
import { logger } from '../../utils/logger';
import { ensureDir, getStoragePath } from '../../utils/helpers';
import { STORAGE_PATH } from '../../config/constants';
import { CompositionData } from '../composition/types';
import { RenderInput, RenderProgress } from './types';

const SERVER_PORT = process.env.PORT || 3001;
const SERVER_BASE = `http://localhost:${SERVER_PORT}`;

// ── In-Memory Progress Tracking ──

const renderProgress = new Map<string, RenderProgress>();

// ── Cached Bundle ──

let cachedBundlePath: string | null = null;

async function getBundlePath(): Promise<string> {
  if (cachedBundlePath) return cachedBundlePath;

  const { bundle } = await import('@remotion/bundler');
  const entryPoint = path.join(process.cwd(), 'remotion', 'src', 'index.ts');

  logger.info('Bundling Remotion project...', { entryPoint });

  cachedBundlePath = await bundle({
    entryPoint,
    onProgress: (progress: number) => {
      if (progress % 25 === 0) logger.debug(`Bundle progress: ${progress}%`);
    },
  });

  logger.info('Remotion bundle ready', { bundlePath: cachedBundlePath });
  return cachedBundlePath;
}

// ── Render ──

export async function render(videoId: string, input?: RenderInput) {
  const prisma = getPrisma();

  const video = await prisma.video.findUnique({
    where: { id: videoId },
    select: { id: true, status: true, compositionData: true },
  });

  if (!video) throw new NotFoundError('Video');
  const allowedStatuses = ['COMPOSING', 'RENDERING', 'FAILED'];
  if (!allowedStatuses.includes(video.status)) {
    throw new ValidationError(`Video must be in ${allowedStatuses.join(' or ')} status to render`);
  }
  if (!video.compositionData) throw new NotFoundError('Composition');

  // Prevent duplicate renders
  const existing = renderProgress.get(videoId);
  if (existing?.status === 'rendering') {
    throw new ValidationError('Render already in progress');
  }

  // Set status to RENDERING
  await prisma.video.update({
    where: { id: videoId },
    data: { status: 'RENDERING' },
  });

  renderProgress.set(videoId, { progress: 0, status: 'rendering' });

  // Fire-and-forget background render
  renderInBackground(videoId, video.compositionData as unknown as CompositionData, input).catch(
    (err) => {
      logger.error('Background render crashed', { videoId, error: err.message });
    },
  );

  return {
    videoId,
    status: 'RENDERING',
    progress: 0,
  };
}

// ── Get Render Status ──

export async function getRenderStatus(videoId: string) {
  const prisma = getPrisma();

  const video = await prisma.video.findUnique({
    where: { id: videoId },
    select: { id: true, status: true, renderFile: true },
  });

  if (!video) throw new NotFoundError('Video');

  const progress = renderProgress.get(videoId);

  return {
    videoId: video.id,
    status: video.status,
    renderFile: video.renderFile,
    progress: progress?.progress ?? null,
    renderStatus: progress?.status ?? (video.renderFile ? 'done' : null),
    error: progress?.error ?? null,
  };
}

// ── Background Render ──

async function renderInBackground(
  videoId: string,
  compositionData: CompositionData,
  input?: RenderInput,
) {
  const prisma = getPrisma();

  try {
    // Resolve local file paths to HTTP URLs served by Express static middleware
    const toHttpUrl = (filePath: string) => {
      const relative = path.relative(STORAGE_PATH, filePath).replace(/\\/g, '/');
      return `${SERVER_BASE}/storage/${relative}`;
    };

    const audioUrl = toHttpUrl(compositionData.audio.file);

    // Convert scene asset URLs: local video files → HTTP URLs, remote images stay as-is
    const scenes = compositionData.scenes.map((scene) => ({
      ...scene,
      asset: {
        ...scene.asset,
        url: scene.asset.type === 'video' && !scene.asset.url.startsWith('http')
          ? toHttpUrl(scene.asset.url)
          : scene.asset.url,
      },
    }));

    const propsData: CompositionData = {
      ...compositionData,
      audio: { ...compositionData.audio, file: audioUrl },
      scenes,
    };

    // Bundle Remotion project (cached after first call)
    const bundlePath = await getBundlePath();

    // Select composition with dynamic metadata
    const { selectComposition, renderMedia } = await import('@remotion/renderer');
    const composition = await selectComposition({
      serveUrl: bundlePath,
      id: 'MainVideo',
      inputProps: { compositionData: propsData },
      timeoutInMilliseconds: 60000,
    });

    // Prepare output directory
    const outputDir = getStoragePath('renders');
    await ensureDir(outputDir);
    const outputFile = path.join(outputDir, `${videoId}.mp4`);

    logger.info('Starting render', {
      videoId,
      outputFile,
      frames: composition.durationInFrames,
      fps: composition.fps,
      resolution: `${composition.width}x${composition.height}`,
    });

    await renderMedia({
      composition,
      serveUrl: bundlePath,
      codec: 'h264',
      outputLocation: outputFile,
      inputProps: { compositionData: propsData },
      crf: input?.crf ?? 18,
      timeoutInMilliseconds: 120000,
      onProgress: (update) => {
        const pct = Math.round(update.progress * 100);
        renderProgress.set(videoId, { progress: pct, status: 'rendering' });
        if (pct % 10 === 0) {
          logger.debug(`Render progress: ${pct}%`, { videoId });
        }
      },
    });

    // Update DB with output file path
    await prisma.video.update({
      where: { id: videoId },
      data: { renderFile: outputFile },
    });

    renderProgress.set(videoId, { progress: 100, status: 'done' });
    logger.info('Render complete', { videoId, outputFile });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown render error';
    logger.error('Render failed', { videoId, error: message });

    renderProgress.set(videoId, { progress: 0, status: 'error', error: message });

    await prisma.video.update({
      where: { id: videoId },
      data: { status: 'FAILED' },
    });
  }
}
