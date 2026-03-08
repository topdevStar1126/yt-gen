import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/helpers';
import * as renderService from './service';

export const render = asyncHandler(async (req: Request, res: Response) => {
  const result = await renderService.render(req.params.videoId as string, req.body);
  res.status(202).json({ data: result });
});

export const getStatus = asyncHandler(async (req: Request, res: Response) => {
  const result = await renderService.getRenderStatus(req.params.videoId as string);
  res.json({ data: result });
});
