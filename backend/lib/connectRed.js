import Redis from 'ioredis';
import logger from './winston.utils.js';
import "dotenv/config.js";
const redis = new Redis({
	host: process.env.REDIS_HOST,
	port: parseInt(process.env.REDIS_PORT, 10),
	username: process.env.REDIS_USERNAME,
	password: process.env.REDIS_PASSWORD,
});

redis.on('error', (err) => {
  	logger.error('Redis Client Error', err);
});
redis.on('connect', async () => {
	logger.info('Connected to Redis');
});
export async function cacheWithRedis(key, fn, ttl = 60) {
    const cached = await redis.get(key);
    if (cached) return JSON.parse(cached);
    const result = await fn();
    await redis.set(key, JSON.stringify(result), 'EX', ttl);
    return result;
}

export default redis;