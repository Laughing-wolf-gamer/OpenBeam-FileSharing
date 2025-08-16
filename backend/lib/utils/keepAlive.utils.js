import dotenv from 'dotenv';
import { allowedOrigins } from '../other.utils.js';
import logger from '../winston.utils.js';
dotenv.config()

export function startKeepAlive(url) {
    if (process.env.NODE_ENV !== "production") {
        logger.warn("KeepAlive is not running in non-production mode.");
        return;
    }

    if (!url) {
        logger.warn("KeepAlive URL is not defined.");
        return;
    }

    const INTERVAL = Number(process.env.PING_TIMER);

    if (isNaN(INTERVAL) || INTERVAL <= 0) {
        logger.error("Invalid PING_TIMER value. Must be a positive number.");
        return;
    }

    logger.info(`[KeepAlive] Starting self-ping to ${url} every ${INTERVAL} ms`);

    setInterval(async () => {
        const timestamp = new Date().toISOString();
        try {
            const res = await fetch(url);
            logger.info(`[KeepAlive] Ping success: ${res.status} at ${timestamp}`);
        } catch (err) {
            logger.error(`[KeepAlive] Ping failed: ${err.message} at ${timestamp}`);
        }
    }, INTERVAL);
}
export const checkCorsOrigin = (origin, callback) => {
    console.log("Checking CORS origin:", origin, allowedOrigins);
    if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
    } else {
        logger.warn(`❌ CORS Blocked Origin: ${origin}`);
        callback(new Error('Not allowed by CORS'));
    }
};