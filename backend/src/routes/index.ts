import { Router } from 'express';

const apiRouter = Router();

// Module routes are registered here as they are implemented.
import { planningRoutes } from '../modules/content-planning/routes';
import { scriptRoutes } from '../modules/script-generation/routes';

apiRouter.use('/planning', planningRoutes);
apiRouter.use('/script', scriptRoutes);

export { apiRouter };
