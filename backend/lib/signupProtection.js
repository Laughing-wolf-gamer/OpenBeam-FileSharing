import crypto from 'crypto';
import redis from './connectRed.js';
import logger from './winston.utils.js';

export const normalizeEmail = value => typeof value === 'string' ? value.trim().toLowerCase() : '';
export const digest = value => crypto.createHash('sha256').update(value).digest('hex');
const domains = new Set(('mailinator.com guerrillamail.com guerrillamail.net grr.la sharklasers.com tempmail.com temp-mail.org 10minutemail.com yopmail.com throwawaymail.com getnada.com dispostable.com maildrop.cc ' + (process.env.DISPOSABLE_EMAIL_DOMAINS || '').replaceAll(',', ' ')).split(/\s+/));
export function isDisposableEmail(email) {
    const parts = normalizeEmail(email).split('@').pop().split('.');
    return parts.some((_, index) => domains.has(parts.slice(index).join('.')));
}
export function logSignup(req, event, email = req.body?.email) {
    logger.info('signup_abuse', { event, ip: req.ip, emailHash: digest(normalizeEmail(email)), userAgent: String(req.get('user-agent') || '').slice(0, 256) });
}

export async function consumeSignupAttempt(req, res, email) {
    if (isDisposableEmail(email)) {
        logSignup(req, 'disposable_oauth_email', email);
        res.status(400).json({ success:false, message:'Please use a permanent email address.' });
        return false;
    }
    let allowed = false;
    await signupRateLimit('register', 5, 3600)(req, res, () => { allowed = true; });
    return allowed;
}

// Atomic shared windows work across backend instances; Redis failure fails closed.
export const signupRateLimit = (scope, max, seconds) => async (req, res, next) => {
    try {
        const count = await redis.eval("local n = redis.call('INCR', KEYS[1]); if n == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end; return n", 1, `signup:${scope}:${digest(req.ip || '')}`, seconds);
        if (count > max) {
            logSignup(req, `${scope}_rate_limited`);
            res.set('Retry-After', String(seconds));
            return res.status(429).json({ success: false, message: 'Too many attempts. Please try again later.' });
        }
        next();
    } catch (error) {
        logger.error('Signup rate limiter unavailable: ' + error.message);
        res.status(503).json({ success: false, message: 'Please try again later.' });
    }
};

export async function requireTurnstile(req, res, next) {
    const token = req.body?.turnstileToken;
    const secret = process.env.TURNSTILE_SECRET_KEY;
    if (!secret) return res.status(503).json({ success: false, message: 'Signup verification is not configured.' });
    if (typeof token !== 'string' || !token || token.length > 2048) {
        logSignup(req, 'captcha_missing');
        return res.status(400).json({ success: false, message: 'Complete CAPTCHA verification.' });
    }
    try {
        const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
            method: 'POST', body: new URLSearchParams({ secret, response: token, remoteip: req.ip }), signal: AbortSignal.timeout(10000),
        });
        const result = await response.json();
        const hosts = (process.env.TURNSTILE_HOSTNAMES || '').split(',').map(v => v.trim()).filter(Boolean);
        if (!response.ok || !result.success || (hosts.length && !hosts.includes(result.hostname))) {
            logSignup(req, 'captcha_rejected');
            return res.status(400).json({ success: false, message: 'CAPTCHA expired or failed. Please try again.' });
        }
        next();
    } catch {
        logSignup(req, 'captcha_unavailable');
        res.status(503).json({ success: false, message: 'CAPTCHA verification unavailable. Please try again.' });
    }
}
