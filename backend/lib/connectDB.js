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

	const collection =
		mongoose.connection.db.collection("files_dev");

	const indexes = await collection.indexes();

	logger.info("Before indexes:");
	logger.info(JSON.stringify(indexes, null, 2));

	try {
		await collection.dropIndex("fileId_1");

		logger.info("Dropped fileId_1 index");
	} catch (err) {
		logger.warn("Index not found:", err.message);
	}

	const after = await collection.indexes();

	logger.info("After indexes:");
	logger.info(JSON.stringify(after, null, 2));

	await mongoose.disconnect();
}