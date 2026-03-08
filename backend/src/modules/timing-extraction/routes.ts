import { Router } from 'express';
import { validate } from '../../middleware/validate';
import * as controller from './controller';
import { videoIdSchema } from './types';

export const timingRoutes = Router();

timingRoutes.post('/:videoId/extract', validate(videoIdSchema), controller.extract);
timingRoutes.post('/:videoId/re-extract', validate(videoIdSchema), controller.reExtract);
timingRoutes.get('/:videoId', validate(videoIdSchema), controller.get);
