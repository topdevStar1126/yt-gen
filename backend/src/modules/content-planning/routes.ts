import { Router } from 'express';
import { validate } from '../../middleware/validate';
import * as controller from './controller';
import { createVideoSchema, updateVideoSchema, listVideosSchema, videoIdSchema } from './types';

export const planningRoutes = Router();

planningRoutes.post('/', validate(createVideoSchema), controller.create);
planningRoutes.get('/', validate(listVideosSchema), controller.list);
planningRoutes.get('/:id', validate(videoIdSchema), controller.getById);
planningRoutes.patch('/:id', validate(updateVideoSchema), controller.update);
planningRoutes.delete('/:id', validate(videoIdSchema), controller.remove);
