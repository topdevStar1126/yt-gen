import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/helpers';
import * as planningService from './service';
import { ListVideosQuery } from './types';

export const create = asyncHandler(async (req: Request, res: Response) => {
  const video = await planningService.createVideo(req.body);
  res.status(201).json({ data: video });
});

export const getById = asyncHandler(async (req: Request, res: Response) => {
  const video = await planningService.getVideo(req.params.id as string);
  res.json({ data: video });
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  const video = await planningService.updateVideo(req.params.id as string, req.body);
  res.json({ data: video });
});

export const remove = asyncHandler(async (req: Request, res: Response) => {
  await planningService.deleteVideo(req.params.id as string);
  res.status(204).send();
});

export const list = asyncHandler(async (req: Request, res: Response) => {
  const query = req.query as unknown as ListVideosQuery;
  const result = await planningService.listVideos(query);
  res.json(result);
});
