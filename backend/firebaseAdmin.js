// backend/firebaseAdmin.js (ESM-compatible)
import admin from 'firebase-admin';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Get __dirname in ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Read service account JSON
const serviceAccount = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'serviceAccountKey.json'), 'utf-8')
);

// Initialize Firebase Admin SDK with Storage bucket
/* admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
//   storageBucket: 'file-storage-2524c.appspot.com' // ✅ Replace with your actual bucket name
});

// Export bucket instance
const bucket = admin.storage().bucket();

export default bucket; */
if (!admin.apps.length) {
	admin.initializeApp({
		credential: admin.credential.cert(serviceAccount)
	});
}

const db = admin.firestore();

export { db };
