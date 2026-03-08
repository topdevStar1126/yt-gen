import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/helpers';
import * as audioService from './service';
import { GenerateAudioInput } from './types';

export const generate = asyncHandler(async (req: Request, res: Response) => {
  const input = req.body as GenerateAudioInput | undefined;
  const result = await audioService.generateAudio(req.params.videoId as string, input);
  res.status(201).json({ data: result });
});

export const regenerate = asyncHandler(async (req: Request, res: Response) => {
  const input = req.body as GenerateAudioInput | undefined;
  const result = await audioService.regenerateAudio(req.params.videoId as string, input);
  res.status(201).json({ data: result });
});

export const get = asyncHandler(async (req: Request, res: Response) => {
  const result = await audioService.getAudio(req.params.videoId as string);
  res.json({ data: result });
});
