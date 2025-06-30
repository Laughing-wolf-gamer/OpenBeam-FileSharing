import { generateKeyPairSync } from 'crypto';
import dotenv from 'dotenv';
import Settings from '../models/site.settings.model.js';
import rateLimit from 'express-rate-limit';

dotenv.config();

// Limit to 5 requests per 15 minutes
export const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: Number(process.env.MAX_ATTEMPTS), // limit each IP to 5 login requests per windowMs
    message: {
        success: false,
        message: 'Too many login attempts from this IP, please try again after 15 minutes',
    },
    standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
    legacyHeaders: false, // Disable the `X-RateLimit-*` headers
});

export function generateUserKeyPair() {
	const { publicKey, privateKey } = generateKeyPairSync('rsa', {
		modulusLength: 2048,  // secure enough for most use cases
		publicKeyEncoding: {
			type: 'spki',       // recommended public key encoding
			format: 'pem'
		},
		privateKeyEncoding: {
			type: 'pkcs8',      // recommended private key encoding
			format: 'pem',
			cipher: 'aes-256-cbc',  // encrypt the private key on disk
			passphrase: 'your-strong-passphrase-here'  // You should protect this better in production
		}
	});

	return { publicKey, privateKey };
}
export function fillTemplate(template, data) {
    return template.replace(/{(\w+)}/g, (_, key) => data[key] || '');
}

export const getSettings = async()=>{
	const settings = await Settings.findOne({}).select("-__v -_id");
	return settings.emailTemplate;
}

export const getExpiresTime = (expiration) => {
	const expiresAt = new Date();
	switch(expiration){
		case "1m":
			expiresAt.setMinutes(expiresAt.getMinutes() + 1);
			break;
		case "2m":
			expiresAt.setMinutes(expiresAt.getMinutes() + 2);
			break;
		case "10m":
			expiresAt.setMinutes(expiresAt.getMinutes() + 10);
			break;
		case "30m":
			expiresAt.setMinutes(expiresAt.getMinutes() + 30);
			break;
		case '60m':
			expiresAt.setMinutes(expiresAt.getMinutes() + 60);
			break;
		default:
			expiresAt.setDate(expiresAt.getDate() + parseInt(expiration));
			break
	}
	return expiresAt;
}

export const allowedOrigins = [
    process.env.API_URL,
    process.env.CLIENT_URL,
    process.env.ADMIN_CLIENT_URL,
];
