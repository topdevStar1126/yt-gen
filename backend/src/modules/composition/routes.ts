import { Router } from 'express';
import { validate } from '../../middleware/validate';
import * as controller from './controller';
import { videoIdSchema, composeSchema } from './types';

export const compositionRoutes = Router();

compositionRoutes.post('/:videoId/compose', validate(composeSchema), controller.compose);
compositionRoutes.post('/:videoId/re-compose', validate(composeSchema), controller.reCompose);
compositionRoutes.get('/:videoId', validate(videoIdSchema), controller.get);
