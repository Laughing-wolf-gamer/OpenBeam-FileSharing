import { generateKeyPairSync } from 'crypto';

function generateUserKeyPair() {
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
export { generateUserKeyPair };
