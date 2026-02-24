import { Worker, Job } from 'bullmq';
import { redisConfig } from '../../config/redis';
import { logger } from '../../utils/logger';

export function startUploadWorker() {
  const worker = new Worker(
    'upload',
    async (job: Job) => {
      logger.info(`Processing upload job ${job.id}`, job.data);
      // TODO: Implement YouTube upload
    },
    { connection: redisConfig }
  );

  worker.on('completed', (job) => {
    logger.info(`Upload job ${job.id} completed`);
  });

  worker.on('failed', (job, err) => {
    logger.error(`Upload job ${job?.id} failed`, err);
  });

  return worker;
}
