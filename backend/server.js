import express from "express";
import http from "http";
import "dotenv/config";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

import { connectToDb } from "./lib/connectDB.js";
import { UPLOAD_DIR } from "./lib/multer.utils.js";
import { initSocketServer } from "./lib/socket.controller.js";
import { allowedOrigins } from "./lib/other.utils.js";
import { startKeepAlive } from "./lib/utils/keepAlive.utils.js";
import "./lib/cleanupExpiredFiles.js";
import logger from "./lib/winston.utils.js";

import { applyMiddlewares } from "./middleware/index.js";
import { registerRoutes } from "./routes/index.js";
import { startCleanupScheduler } from "./lib/cleanupScheduler.js";

let render;
if (process.env.NODE_ENV !== "production") {
	const { createRequire } = await import("module");
	const require = createRequire(import.meta.url);

	require.extensions[".css"] = () => {};

	require("@babel/register")({
		presets: ["@babel/preset-env", "@babel/preset-react"],
		extensions: [".js", ".jsx"],
		ignore: [/node_modules/, /\.css$/],
	});

	render = require("../frontend/src/serverEntery.jsx").render;
} else {
	render = (await import("../frontend/dist-ssr/serverEntry.jsx")).render;
}

import { renderToString } from "react-dom/server";

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isSSR = process.env.SSR_ENABLED === "true";

const indexPath = path.resolve(__dirname, "../frontend/build/index.html");
let cachedHTML = "";
try {
	cachedHTML = fs.readFileSync(indexPath, "utf8");
} catch (e) {
	logger.warn("Index HTML not preloaded");
}

startCleanupScheduler(__dirname, logger);

applyMiddlewares(app, UPLOAD_DIR);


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

registerRoutes(app);

app.get("/api/health-check", (req, res) => {
	res.status(200).json({ message: "Server is running" });
});

const ssrCache = new Map();
const SSR_CACHE_TTL = 1000 * 60;

app.use(async (req, res) => {
	try {
		if (!isSSR) {
			return res.send(cachedHTML);
		}

		if (ssrCache.has(req.url)) {
			const { html, time } = ssrCache.get(req.url);
			if (Date.now() - time < SSR_CACHE_TTL) {
				return res.send(html);
			}
		}

		const context = {};
		let appHtml = "";

		try {
			appHtml = renderToString(render(req.url, context));
		} catch (err) {
			logger.error("SSR render error:", err);
		}

		const finalHtml = cachedHTML.replace(
			'<div id="root"></div>',
			`<div id="root">${appHtml}</div>`
		);

		ssrCache.set(req.url, {
			html: finalHtml,
			time: Date.now(),
		});

		res.send(finalHtml);
	} catch (err) {
		logger.error("SSR Error:", err.message);
		res.status(500).send("SSR Error");
	}
});

app.use((err, req, res, next) => {
	logger.error("Server Error:", err);
	res.status(500).json({ success: false, message: err.message });
});

// 🚀 Start server
const startServer = async () => {
	try {
		await connectToDb();
		initSocketServer(server, allowedOrigins);

		server.listen(PORT, () => {
			logger.info(`Server running on ${process.env.API_URL}`);
		});

		startKeepAlive(`${process.env.API_URL}/api/health-check`);
	} catch (err) {
		logger.error("Startup error:", err);
		process.exit(1);
	}
};

startServer();