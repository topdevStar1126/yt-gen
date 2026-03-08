import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/helpers';
import * as timingService from './service';

export const extract = asyncHandler(async (req: Request, res: Response) => {
  const result = await timingService.extractTiming(req.params.videoId as string);
  res.status(201).json({ data: result });
});

export const reExtract = asyncHandler(async (req: Request, res: Response) => {
  const result = await timingService.reExtractTiming(req.params.videoId as string);
  res.status(201).json({ data: result });
});

export const get = asyncHandler(async (req: Request, res: Response) => {
  const result = await timingService.getTiming(req.params.videoId as string);
  res.json({ data: result });
});
