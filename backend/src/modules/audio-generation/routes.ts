import { Router } from 'express';
import { validate } from '../../middleware/validate';
import * as controller from './controller';
import { videoIdSchema, generateAudioSchema } from './types';

export const audioRoutes = Router();

audioRoutes.post('/:videoId/generate', validate(generateAudioSchema), controller.generate);
audioRoutes.post('/:videoId/regenerate', validate(generateAudioSchema), controller.regenerate);
audioRoutes.get('/:videoId', validate(videoIdSchema), controller.get);
