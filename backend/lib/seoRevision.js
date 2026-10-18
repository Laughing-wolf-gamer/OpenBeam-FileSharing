import { randomUUID } from 'node:crypto';
let revision = randomUUID();
export const seoRevision = () => revision;
// Install before API routes. Change the namespace before an acknowledgement
// is delivered, including errors after a database save (e.g. Redis failure).
export function trackSeoChanges(req, res, next) {
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && /^\/(?:admin\/blogs|settings|legal|homepage)(?:\/|$)/.test(req.url)) {
        const end = res.end;
        res.end = function (...args) {
            revision = randomUUID();
            return end.apply(this, args);
        };
    }
    next();
}
