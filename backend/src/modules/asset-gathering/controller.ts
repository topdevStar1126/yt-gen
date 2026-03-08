import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/helpers';
import * as assetService from './service';

export const gather = asyncHandler(async (req: Request, res: Response) => {
  const result = await assetService.gatherAssets(req.params.videoId as string, req.body);
  res.status(201).json({ data: result });
});

export const reGather = asyncHandler(async (req: Request, res: Response) => {
  const result = await assetService.reGatherAssets(req.params.videoId as string, req.body);
  res.status(201).json({ data: result });
});

export const get = asyncHandler(async (req: Request, res: Response) => {
  const result = await assetService.getAssets(req.params.videoId as string);
  res.json({ data: result });
});
