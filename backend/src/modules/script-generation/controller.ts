import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/helpers';
import * as scriptService from './service';
import { UpdateScriptInput } from './types';

export const generate = asyncHandler(async (req: Request, res: Response) => {
  const script = await scriptService.generateScript(req.params.videoId as string);
  res.status(201).json({ data: script });
});

export const regenerate = asyncHandler(async (req: Request, res: Response) => {
  const script = await scriptService.regenerateScript(req.params.videoId as string);
  res.status(201).json({ data: script });
});

export const get = asyncHandler(async (req: Request, res: Response) => {
  const script = await scriptService.getScript(req.params.videoId as string);
  res.json({ data: script });
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  const input = req.body as UpdateScriptInput;
  const script = await scriptService.updateScript(req.params.videoId as string, input);
  res.json({ data: script });
});
