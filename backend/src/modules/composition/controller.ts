import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/helpers';
import * as compositionService from './service';

export const compose = asyncHandler(async (req: Request, res: Response) => {
  const result = await compositionService.compose(req.params.videoId as string, req.body);
  res.status(201).json({ data: result });
});

export const reCompose = asyncHandler(async (req: Request, res: Response) => {
  const result = await compositionService.reCompose(req.params.videoId as string, req.body);
  res.status(201).json({ data: result });
});

export const get = asyncHandler(async (req: Request, res: Response) => {
  const result = await compositionService.getComposition(req.params.videoId as string);
  res.json({ data: result });
});
