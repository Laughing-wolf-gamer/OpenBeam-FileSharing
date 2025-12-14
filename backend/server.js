import express from 'express';
import http from 'http';
import dotenv from 'dotenv';
dotenv.config();

import path from 'path';
import { fileURLToPath } from 'url';

import { connectToDb } from './lib/connectDB.js';
import { UPLOAD_DIR } from './lib/multer.utils.js';
import { initSocketServer } from './lib/socket.controller.js';
import { allowedOrigins } from './lib/other.utils.js';
import { startKeepAlive } from './lib/utils/keepAlive.utils.js';
import './lib/cleanupExpiredFiles.js';
import logger from './lib/winston.utils.js';

import { applyMiddlewares } from './middleware/index.js';
import { registerRoutes } from './routes/index.js';
import { startCleanupScheduler } from './lib/cleanupScheduler.js';

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 1020;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Schedule cleanup worker
startCleanupScheduler(__dirname, logger);

// Apply all middlewares
applyMiddlewares(app,UPLOAD_DIR);



// Register all routes
registerRoutes(app, UPLOAD_DIR);

// Health check and error logging
app.get('/api/health-check', (req, res) => {
    res.status(200).json({ message: "Server is running" });
});

app.post('/api/v1/log-client-error', (req, res) => {
    const { message, time } = req.body;
    logger.error(`[FRONT-END-CLIENT-ERROR] ${time}: ${message}`);
    res.sendStatus(200);
});

/* app.use((err, req, res, next) => {
    logger.error("❗Server Error:" + err.message);
    res.status(500).json({ success: false, message: err.message || 'Internal Server Error' });
}); */
app.use((err, req, res, next) => {
    const path = req.originalUrl || req.url;
    const method = req.method;
    const ip = req.ip || req.connection?.remoteAddress;

    logger.error(`❗Server Error: ${err.message}`, {
        method,
        path,
        url: `${req.protocol}://${req.get('host')}${path}`,
        ip,
        status: err.status || err.statusCode || 500,
        referrer: req.get('referer') || req.get('referrer'),
        userAgent: req.get('user-agent'),
        stack: err.stack,
    });

    return res.status(500).json({ success: false, message: err.message || 'Internal Server Error' });
});

const startServer = async () => {
    try {
        await connectToDb();
        initSocketServer(server, allowedOrigins);
        server.listen(PORT, () => {
            logger.info(`Server & Socket.IO is running on ${process.env.API_URL}`);
        });
        try {
            startKeepAlive(`${process.env.API_URL}/api/health-check`)
        } catch (error) {
            logger.error("Failed to start keep-alive:", error.message);
        }
    } catch (err) {
        logger.error("Failed to start server:" + err.message);
        process.exit(1);
    }
};

startServer();
