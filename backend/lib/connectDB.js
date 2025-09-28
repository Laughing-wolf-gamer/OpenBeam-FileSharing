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

	const indexes = await mongoose.connection.db.collection("files").indexes();
	console.log("Before:", indexes);

	// Drop unique index if exists
	try {
		await mongoose.connection.db.collection("files").dropIndex("uniqueId_1");
		console.log("Dropped uniqueId_1 index");
	} catch (err) {
		console.log("Index not found or already dropped:", err.message);
	}

	const after = await mongoose.connection.db.collection("files").indexes();
	console.log("After:", after);

	await mongoose.disconnect();
}
