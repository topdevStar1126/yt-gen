import { Worker, Job } from 'bullmq';
import { redisConfig } from '../../config/redis';
import { logger } from '../../utils/logger';

export function startRenderWorker() {
  const worker = new Worker(
    'render',
    async (job: Job) => {
      logger.info(`Processing render job ${job.id}`, job.data);
      // TODO: Implement Remotion rendering
    },
    { connection: redisConfig }
  );

  worker.on('completed', (job) => {
    logger.info(`Render job ${job.id} completed`);
  });

  worker.on('failed', (job, err) => {
    logger.error(`Render job ${job?.id} failed`, err);
  });

  return worker;
}
