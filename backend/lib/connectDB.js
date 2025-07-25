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