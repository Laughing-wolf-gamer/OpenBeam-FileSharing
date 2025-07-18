import dotenv from 'dotenv';
import { allowedOrigins } from '../other.utils.js';
dotenv.config()

export function startKeepAlive(url) {
    if (process.env.NODE_ENV !== "production") {
        console.log("KeepAlive is not running in non-production mode.");
        return;
    }

    if (!url) {
        console.error("KeepAlive URL is not defined.");
        return;
    }

    const INTERVAL = Number(process.env.PING_TIMER);

    if (isNaN(INTERVAL) || INTERVAL <= 0) {
        console.error("Invalid PING_TIMER value. Must be a positive number.");
        return;
    }

    console.log(`[KeepAlive] Starting self-ping to ${url} every ${INTERVAL} ms`);

    setInterval(async () => {
        const timestamp = new Date().toISOString();
        try {
            const res = await fetch(url);
            console.log(`[KeepAlive] Ping success: ${res.status} at ${timestamp}`);
        } catch (err) {
            console.error(`[KeepAlive] Ping failed: ${err.message} at ${timestamp}`);
        }
    }, INTERVAL);
}
export const checkCorsOrigin = (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
    } else {
        console.warn("❌ CORS Blocked Origin:", origin);
        callback(new Error('Not allowed by CORS'));
    }
};