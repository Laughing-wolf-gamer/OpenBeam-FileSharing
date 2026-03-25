import { Queue } from 'bullmq';
import redis from './connectRed.js';

export const mergeQueue = new Queue('merge', {
  connection: redis.options,
});