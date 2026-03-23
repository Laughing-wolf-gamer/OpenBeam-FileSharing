import express from 'express';
import http from 'http';
import "dotenv/config";

import fs from 'fs';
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
import { createRequire } from "module";
const require = createRequire(import.meta.url);

if (typeof require !== "undefined") {
  require.extensions[".css"] = () => {};
}
require("@babel/register")({
	presets: ["@babel/preset-env", "@babel/preset-react"],
	extensions: [".js", ".jsx"],
	ignore: [/node_modules/, /\.css$/],
});
const { render } = require("../frontend/src/serverEntery.jsx");
import { renderToString } from "react-dom/server";

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isSSR = process.env.SSR_ENABLED === "true";

// Schedule cleanup worker
startCleanupScheduler(__dirname, logger);
app.use(
	express.static(path.resolve(__dirname, "../frontend/build"), {
		maxAge: "365d",
		setHeaders: (res, filePath) => {
			if (filePath.endsWith(".html")) {
				res.setHeader("Cache-Control", "no-store");
			} else {
				res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
			}
		},
	})
);
// Apply all middlewares
applyMiddlewares(app,UPLOAD_DIR);


// Register all routes
registerRoutes(app, UPLOAD_DIR);
// IMPORTANT: place this AFTER routes if you want APIs to work correctly
app.use(async (req, res) => {
	try {
		const isProduction = process.env.NODE_ENV === 'production';
		const indexFile = isProduction ? path.resolve(__dirname, "../frontend/build/index.html")
			: path.resolve(__dirname, "../frontend/public/index.html");
		const htmlData = fs.readFileSync(indexFile, "utf8");

		if (!isSSR) {
			return res.send(htmlData);
		}

		const context = {};
		const appHtml = renderToString(render(req.url, context));

		const html = htmlData.replace(
			'<div id="root"></div>',
			`<div id="root">${appHtml}</div>`
		);

		res.send(html);

	} catch (err) {
		logger.error("SSR Error:", err.message);
		res.status(500).send("SSR Error");
	}
});

// Health check and error logging
app.get('/api/health-check', (req, res) => {
    res.status(200).json({ message: "Server is running" });
});

app.post('/api/v1/log-client-error', (req, res) => {
    const { message, time } = req.body;
    logger.error(`[FRONT-END-CLIENT-ERROR] ${time}: ${message}`);
    res.sendStatus(200);
});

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
