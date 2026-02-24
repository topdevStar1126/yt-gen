import { Queue } from 'bullmq';
import { redisConfig } from '../config/redis';

let _pipelineQueue: Queue;
let _renderQueue: Queue;
let _uploadQueue: Queue;

export function getPipelineQueue(): Queue {
  if (!_pipelineQueue) {
    _pipelineQueue = new Queue('pipeline', { connection: redisConfig });
  }
  return _pipelineQueue;
}

export function getRenderQueue(): Queue {
  if (!_renderQueue) {
    _renderQueue = new Queue('render', { connection: redisConfig });
  }
  return _renderQueue;
}

export function getUploadQueue(): Queue {
  if (!_uploadQueue) {
    _uploadQueue = new Queue('upload', { connection: redisConfig });
  }
  return _uploadQueue;
}
