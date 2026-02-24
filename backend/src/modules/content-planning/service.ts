import { Prisma } from '@prisma/client';
import { getPrisma } from '../../config/database';
import { VIDEO_LENGTHS } from '../../config/constants';
import { NotFoundError } from '../../utils/errors';
import { CreateVideoInput, UpdateVideoInput, ListVideosQuery } from './types';

export async function createVideo(input: CreateVideoInput) {
  const prisma = getPrisma();

  return prisma.video.create({
    data: {
      title: input.title,
      niche: input.niche,
      length: input.length,
      language: input.language,
      topic: input.topic,
      keywords: input.keywords ?? [],
      targetAudience: input.targetAudience,
    },
  });
}

export async function getVideo(id: string) {
  const prisma = getPrisma();

  const video = await prisma.video.findUnique({
    where: { id },
    include: {
      script: true,
      assets: true,
      pipelineRuns: { orderBy: { createdAt: 'desc' } },
      analytics: true,
    },
  });

  if (!video) throw new NotFoundError('Video');
  return video;
}

export async function updateVideo(id: string, input: UpdateVideoInput) {
  const prisma = getPrisma();

  try {
    return await prisma.video.update({
      where: { id },
      data: input,
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
      throw new NotFoundError('Video');
    }
    throw error;
  }
}

export async function deleteVideo(id: string) {
  const prisma = getPrisma();

  try {
    await prisma.video.delete({ where: { id } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
      throw new NotFoundError('Video');
    }
    throw error;
  }
}

export async function listVideos(query: ListVideosQuery) {
  const prisma = getPrisma();

  const where: Prisma.VideoWhereInput = {};
  if (query.niche) where.niche = query.niche;
  if (query.length) where.length = query.length;
  if (query.language) where.language = query.language;
  if (query.status) where.status = query.status;

  const [data, total] = await Promise.all([
    prisma.video.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
      include: { analytics: true },
    }),
    prisma.video.count({ where }),
  ]);

  return {
    data,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    },
  };
}

export function getLengthConfig(length: keyof typeof VIDEO_LENGTHS) {
  return VIDEO_LENGTHS[length];
}
