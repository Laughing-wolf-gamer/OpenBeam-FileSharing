import dotenv from 'dotenv';
import dns from 'dns';
import { allowedOrigins } from '../other.utils.js';
import logger from '../winston.utils.js';
dotenv.config()

export const logFrontendErrors = (req,res)=>{
	const { message, time } = req.body;
  	logger.error(`[CLIENT-ERROR] ${time}: ${message}`);
	res.sendStatus(200);
}
export const checkEmailDns = (req, res) => {
    const { email } = req.body;
    logger.info(`Validating email domain for: ${email}`);

    // Basic email format check
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) {
        logger.error(`Invalid email format: ${email}`);
        return res.status(400).json({ sendable: false, reason: 'Invalid format' });
    }

    const domain = email.split('@')[1];

    // Optionally: block disposable domains (add your own list)
    const disposableDomains = ['mailinator.com', 'tempmail.com', '10minutemail.com','doodrops.org'];
    if (disposableDomains.includes(domain)) {
        logger.warn(`Disposable email domain blocked: ${domain}`);
        return res.status(400).json({ sendable: false, reason: 'Disposable domain' });
    }

    dns.resolveMx(domain, (err, addresses) => {
        if (err || !addresses || addresses.length === 0) {
            logger.error(`Invalid email domain: ${domain}`);
            return res.status(400).json({ sendable: false, reason: 'No MX records' });
        }
        return res.status(200).json({ sendable: true });
    });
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