import { Router } from 'express';

const apiRouter = Router();

// Module routes are registered here as they are implemented.
import { planningRoutes } from '../modules/content-planning/routes';
import { scriptRoutes } from '../modules/script-generation/routes';
import { audioRoutes } from '../modules/audio-generation/routes';
import { timingRoutes } from '../modules/timing-extraction/routes';
import { assetRoutes } from '../modules/asset-gathering/routes';
import { compositionRoutes } from '../modules/composition/routes';
import { renderRoutes } from '../modules/rendering/routes';

apiRouter.use('/planning', planningRoutes);
apiRouter.use('/script', scriptRoutes);
apiRouter.use('/audio', audioRoutes);
apiRouter.use('/timing', timingRoutes);
apiRouter.use('/assets', assetRoutes);
apiRouter.use('/composition', compositionRoutes);
apiRouter.use('/render', renderRoutes);

export { apiRouter };
