import 'dotenv/config';
import logger from '../winston.utils.js';
import { allowedOrigins } from '../other.utils.js';

export const generateOTP = (length = 6, options = { numericOnly: true }) => {
	const digits = '0123456789';
	const alphanum = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
	const chars = options.numericOnly ? digits : alphanum;

	let otp = '';
	for (let i = 0; i < length; i++) {
		otp += chars[Math.floor(Math.random() * chars.length)];
	}
	return otp;
}
export function startKeepAlive(url) {
    if (process.env.API_LIVE === 'development') {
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
	logger.info(`CORS check for origin: ${origin}`);
    if (!origin || allowedOrigins.includes(origin)) {
		logger.info(`CORS Allowed Origin: ${origin}`);
        callback(null, true);
    } else {
        logger.warn(`CORS Blocked Origin: ${origin}`);
        callback(new Error('Not allowed by CORS'));
    }
};
export const safe = (fn) => (req, res, next) => {
	if (typeof fn !== "function") {
		logger.error("Invalid handler");
		return res.status(500).send("Invalid handler");
	}
	return fn(req, res, next);
};
export function safeUse(path, ...handlers) {
	handlers.forEach((h, i) => {
		if (typeof h !== 'function') {
			throw new Error(`Middleware at index ${i} for path ${path} is not a function`);
		}
	});
	app.use(path, ...handlers);
}