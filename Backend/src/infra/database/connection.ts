import mongoose from "mongoose";
import { env } from "../../config/env.config";
import logger from "../../core/logger/logger";
import { ensureMetricsSchema } from "./migrations";

const connectDB = async () => {
    try {
        const conn = await mongoose.connect(env.MONGODB_URI);
        logger.info(`MongoDB Connected: ${conn.connection.host}`);
        await ensureMetricsSchema();
    } catch (error) {
        logger.error(`MongoDB Connection Error: ${error instanceof Error ? error.message : error}`);
        process.exit(1);
    }
};

export default connectDB;
