import dotenv from 'dotenv';
import { allowedOrigins } from '../other.utils.js';
import logger from '../winston.utils.js';
dotenv.config()



export const logFrontendErrors = (req,res)=>{
	const { message, time } = req.body;
  	logger.error(`[CLIENT-ERROR] ${time}: ${message}`);
	res.sendStatus(200);
}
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
    if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
    } else {
        logger.warn(`❌ CORS Blocked Origin: ${origin}`);
        callback(new Error('Not allowed by CORS'));
    }
};