import { Router } from 'express';
import { validate } from '../../middleware/validate';
import * as controller from './controller';
import { videoIdSchema, gatherAssetsSchema } from './types';

export const assetRoutes = Router();

assetRoutes.post('/:videoId/gather', validate(gatherAssetsSchema), controller.gather);
assetRoutes.post('/:videoId/re-gather', validate(gatherAssetsSchema), controller.reGather);
assetRoutes.get('/:videoId', validate(videoIdSchema), controller.get);
