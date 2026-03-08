import { Router } from 'express';
import { validate } from '../../middleware/validate';
import * as controller from './controller';
import { videoIdSchema, renderSchema } from './types';

export const renderRoutes = Router();

renderRoutes.post('/:videoId/render', validate(renderSchema), controller.render);
renderRoutes.get('/:videoId', validate(videoIdSchema), controller.getStatus);
