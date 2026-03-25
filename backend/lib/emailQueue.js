import { Queue } from 'bullmq';
import redis from './connectRed.js';

export const emailQueue = new Queue('email', {
  connection: redis.options,
});