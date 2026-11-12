import redis from '../lib/connectRed.js';

export async function checkoutIntent(req, res, next) {
    const intent = req.get('X-Checkout-Intent');
    if (!intent) return next(); // Preserve the existing checkout API contract.
    if (!/^[a-zA-Z0-9-]{16,80}$/.test(intent)) return res.status(400).json({ message: 'Invalid checkout request.' });
    const key = `checkout-intent:${req.user.id}:${intent}`;
    try {
        const saved = await redis.get(key);
        if (saved && saved !== 'pending') return res.json(JSON.parse(saved));
        if (!await redis.set(key, 'pending', 'EX', 300, 'NX')) return res.status(409).json({ message: 'Checkout is already being created. Please wait before retrying.' });
        const json = res.json.bind(res);
        res.json = body => {
            if (res.statusCode >= 200 && res.statusCode < 300 && (body.url || body.checkoutUrl)) {
                void redis.set(key, JSON.stringify(body), 'EX', 900).catch(() => {});
            } else { void redis.del(key).catch(() => {}); }
            return json(body);
        };
        next();
    } catch { res.status(503).json({ message: 'Checkout is temporarily unavailable. Please try again.' }); }
}
