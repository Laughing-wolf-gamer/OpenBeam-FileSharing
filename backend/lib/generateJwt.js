import jwt from 'jsonwebtoken'
import crypto from 'crypto'

export function signAccessToken(payload, opts = {}) {
    // 15 minutes
    const SECRET_KEY = process.env.JWT_SECRET || crypto.randomBytes(64).toString('hex');
    return jwt.sign(
        { userId: payload.userId, role: payload.role },
        SECRET_KEY,
        { algorithm: 'HS512', expiresIn: '15m', noTimestamp: true, ...opts }
    );
}

export function verifyAccessToken(token) {
    const SECRET_KEY = process.env.JWT_SECRET;
    return jwt.verify(token, SECRET_KEY);
}

export function generateRefreshToken() {
    // random string
    return crypto.randomBytes(48).toString('hex');
}

export function hashRefreshToken(token) {
    return crypto.createHash('sha256').update(token).digest('hex');
}