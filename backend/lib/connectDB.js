import mongoose from "mongoose"
import dotenv from 'dotenv';
import logger from "./winston.utils.js";
dotenv.config();
export const connectToDb = async () => {
	try {
		const connection = await mongoose.connect(process.env.MONGO_URI)
		logger.info(`MongoDB connected: ${connection.connection.host}-${connection.connection.port}`);
	} catch (error) {
		logger.error(`Error connecting to MongoDB: ${error.message}`)		
	}
}
export async function fixIndexes() {
	await mongoose.connect(process.env.MONGO_URI);
	const db = mongoose.connection.db;

	const candidates = [
		process.env.FILES_COLLECTION,
		'files',
		'files_dev',
	].filter(Boolean);
	const collections = Array.from(new Set(candidates.map(String)));

	for (const name of collections) {
		let collection;
		try {
			collection = db.collection(name);
		} catch (err) {
			logger.warn(`[INDEXES] Could not access collection ${name}: ${err.message}`);
			continue;
		}

		let indexes = [];
		try {
			indexes = await collection.indexes();
		} catch (err) {
			logger.warn(`[INDEXES] Failed reading indexes for ${name}: ${err.message}`);
			continue;
		}

		logger.info(`[INDEXES] ${name} before:`);
		logger.info(JSON.stringify(indexes, null, 2));

		// Drop TTL index on expiresAt if present
		const ttlIndexes = indexes.filter((idx) => {
			const key = idx?.key || {};
			return key.expiresAt === 1 && typeof idx.expireAfterSeconds === 'number';
		});
		for (const idx of ttlIndexes) {
			try {
				await collection.dropIndex(idx.name);
				logger.info(`[INDEXES] Dropped TTL index ${idx.name} on ${name}`);
			} catch (err) {
				logger.warn(`[INDEXES] Failed dropping TTL index ${idx.name} on ${name}: ${err.message}`);
			}
		}

		// Drop legacy UNIQUE fileId_1 index only if it's unique
		const fileIdIndex = indexes.find((idx) => idx?.name === 'fileId_1');
		if (fileIdIndex?.unique) {
			try {
				await collection.dropIndex('fileId_1');
				logger.info(`[INDEXES] Dropped unique fileId_1 index on ${name}`);
			} catch (err) {
				logger.warn(`[INDEXES] Failed dropping fileId_1 on ${name}: ${err.message}`);
			}
		}

		try {
			const after = await collection.indexes();
			logger.info(`[INDEXES] ${name} after:`);
			logger.info(JSON.stringify(after, null, 2));
		} catch (err) {
			logger.warn(`[INDEXES] Failed reading indexes after changes for ${name}: ${err.message}`);
		}
	}

	await mongoose.disconnect();
}