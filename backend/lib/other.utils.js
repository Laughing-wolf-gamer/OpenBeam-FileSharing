import { generateKeyPairSync } from 'crypto';
import Settings from '../models/site.settings.model.js';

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
