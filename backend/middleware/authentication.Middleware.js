import"dotenv/config.js";
import jwt from 'jsonwebtoken'
import logger from '../lib/winston.utils.js';
function getBearerToken(req) {
    const auth = req.headers?.authorization;
    if (!auth || typeof auth !== 'string') return null;
    if (!auth.startsWith('Bearer ')) return null;
    return auth.split(' ')[1] || null;
}

function decodeAccess(req) {
    if (req._decodedToken) return req._decodedToken;
    const token = getBearerToken(req);
    if (!token) return null;
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req._decodedToken = decoded;
        return decoded;
    } catch (err) {
		logger.warn('JWT verification error',err);
        req._jwtError = err;
        return null;
    }
}
export const checkTokenPresent = (req, res, next) => {
	const decoded = decodeAccess(req);
	req.user = decoded ? { id: decoded.userId, role: decoded.role } : null;
	logger.info("Token present: ", decoded);
	if(req._jwtError){
		logger.warn('JWT verify failed', { message: req._jwtError.message, name: req._jwtError.name });
	}
	next();
}

export const verifyLoginToken = (req, res, next) => {
    const decoded = decodeAccess(req);
    if (!decoded) {
        const err = req._jwtError;
        if (err) {
            logger.warn('JWT verify failed', { message: err.message, name: err.name });
            return res.status(401).json({ success: false, message: 'Invalid or expired access token' });
        }
        return res.status(401).json({ success: false });
    }
    req.user = { id: decoded.userId, role: decoded.role };
    next();
};

export const requireAuth = verifyLoginToken;

export const protectAdminRoute = (req, res, next) => {
    const decoded = decodeAccess(req);
    if (!decoded) {
        const err = req._jwtError;
        return res.status(401).json({ success: false, message: err ? 'Invalid or expired access token' : 'Authorization required' });
    }
    if (decoded.role !== 'admin' && decoded.role !== 'superadmin') {
        return res.status(403).json({ success: false, message: 'Forbidden: admin access required' });
    }
    req.user = { id: decoded.userId, role: decoded.role };
    next();
};

export const parseUserFromToken = (req, _res, next) => {
    const decoded = decodeAccess(req);
    if (decoded) req.user = { id: decoded.userId, role: decoded.role };
    next();
};

export function ensureAuth(req, res, next) {
    if (req.isAuthenticated?.()) return next();
    return res.status(401).json({ success: false, message: 'Not authenticated' });
}