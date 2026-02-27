import { Router } from 'express';
import { validate } from '../../middleware/validate';
import * as controller from './controller';
import { videoIdSchema, updateScriptSchema } from './types';

export const scriptRoutes = Router();

scriptRoutes.post('/:videoId/generate', validate(videoIdSchema), controller.generate);
scriptRoutes.post('/:videoId/regenerate', validate(videoIdSchema), controller.regenerate);
scriptRoutes.get('/:videoId', validate(videoIdSchema), controller.get);
scriptRoutes.patch('/:videoId', validate(updateScriptSchema), controller.update);
