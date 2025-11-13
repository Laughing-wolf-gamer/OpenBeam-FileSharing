// server.js
import express from 'express';
import cors from 'cors';
import http from 'http';
import dotenv from 'dotenv';
dotenv.config();
import helmet from 'helmet';

import compression from 'compression';
import session from 'express-session';
import passport from 'passport';
import './lib/auth.config.js'; // import the config


/* Utils Route */
/* General Routes */
import downloadRoute from './routes/download.route.js';
import authRoute from './routes/auth.route.js';
import uploadRoute from './routes/uploading.route.js';
import subscribeRoute from './routes/subscribe.route.js';
import captchRoute from './routes/captcha.route.js';
/* Admin Routes */
import adminMediaRoutes from './routes/admin-routes/admin.media.route.js';
import adminAuthRoute from './routes/admin-routes/auth.route.js';
import adminDashboardRoute from './routes/admin-routes/dashboard.route.js';
import adminFilesRoute from './routes/admin-routes/files.route.js';
import adminLiveShareRoute from './routes/admin-routes/liveShare.route.js';
import adminEmailRoute from './routes/admin-routes/admin.email.route.js';
import adminUploadAttemptRoutes from './routes/admin-routes/uploadAttempts.routes.js';
/* Common routes */
import settingRoute from './routes/site.settings.route.js';
import brandingRoute from './routes/branding.route.js'
import homePageRoute from './routes/homepage.content.route.js';
import legalRoute from './routes/legal.route.js';
import contactManagementRoute from './routes/contactManagement.route.js';
import cookieConsentRoute from './routes/cookieConsent.route.js';
import analyticsRoute from './routes/analytics.route.js';
import blogRoutes from './routes/blog.route.js';
import engagmentTrackingRoute from './routes/engagement.routes.js';
import uploadAttemptRoutes from './routes/uploadAttempt.routes.js';
import newsletterRoutes from './routes/newsletter.routes.js';

import emailVerifyRoute from './routes/emailVerify.route.js';

import { connectToDb, fixIndexes } from './lib/connectDB.js';
import { UPLOAD_DIR } from './lib/multer.utils.js';
import { initSocketServer } from './lib/socket.controller.js';
import { allowedOrigins } from './lib/other.utils.js';
import { checkCorsOrigin, startKeepAlive } from './lib/utils/keepAlive.utils.js';

import './lib/cleanupExpiredFiles.js';
import logger from './lib/winston.utils.js';
import { Worker } from 'worker_threads';
import path from 'path';
import { fileURLToPath } from 'url';

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 5000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Schedule cleanup once every 24h (configurable)
const CLEANUP_INTERVAL_MS = Number(process.env.CLEANUP_INTERVAL_MS || 24 * 60 * 60 * 1000);
const CLEANUP_RUN_ON_START = process.env.CLEANUP_RUN_ON_START !== 'false';

let cleanupWorker;
function startCleanupScheduler() {
    try {
        const workerPath = path.join(__dirname, 'lib', 'fileCleanupWorker.js');
        cleanupWorker = new Worker(workerPath);
        cleanupWorker.on('message', (m) => {
            if (m === 'done') logger.info('[CLEANUP] Completed.');
            else if (m === 'skipped') logger.info('[CLEANUP] Skipped (within 24h gate).');
            else logger.debug(`[CLEANUP] ${m}`);
        });
        cleanupWorker.on('error', (e) => logger.error('[CLEANUP] Worker error: ' + e.message));
        cleanupWorker.on('exit', (code) => {
            logger.warn('[CLEANUP] Worker exited with code ' + code);
            // if (code !== 0) setTimeout(startCleanupScheduler, 5000);
        });

        const run = () => cleanupWorker.postMessage('runCleanup');
        if (CLEANUP_RUN_ON_START) run();
        setInterval(run, CLEANUP_INTERVAL_MS);
        logger.info(`[CLEANUP] Scheduled every ${Math.round(CLEANUP_INTERVAL_MS/3600000)}h.`);
    } catch (e) {
        logger.error('[CLEANUP] Failed to start scheduler: ' + e.message);
    }
}

startCleanupScheduler();

// Middleware
app.use(session({
	secret: process.env.SESSION_SECRET,
	resave: false,
	saveUninitialized: false,
	cookie: {
		maxAge: 24 * 60 * 60 * 1000, // 1 day
		httpOnly: true,
		sameSite: 'lax',
		secure: process.env.NODE_ENV === 'production',
	},
}));
app.set('trust proxy', 1);

app.set('trust proxy', (ip) => {
	const trustedProxies = ['127.0.0.1', '::1', process.env.SERVER_IP];
	return trustedProxies.includes(ip);
});
app.use(passport.initialize());
app.use(passport.session());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));
app.use(helmet({
  	contentSecurityPolicy: false,
	action:"sameorigin"
}));

app.use(cors({
	origin: checkCorsOrigin,
	methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
	allowedHeaders: [
		'Content-Type',
		'Authorization',
		'Cache-Control',
		'Expires',
		'Pragma',
		'x-forwarded-for',
		'total-chunks',
		'chunk-number',
		'file-id',
		'folder-id',
		'file-path',
		'x-cancel',
		'x-anon-id',
		'x-chunk-size'
	],
	// Expose custom headers so browser JS can read them (chunk metadata)
	exposedHeaders: [
		'Content-Range',
		'X-Total-Chunks',
		'X-Chunk-Index',
		'X-Chunk-Size',
		'X-Encrypted',
		'X-Original-Size'
	],
	credentials: true,
}));

// Routes
app.use('/api/auth', authRoute);
app.use('/api/upload', uploadRoute);
app.use('/api/subscription', subscribeRoute);
app.use('/api/settings', settingRoute);
app.use('/api/homepage', homePageRoute);
app.use('/api/legal', legalRoute);
app.use('/api/contact-management',contactManagementRoute)
app.use('/api/cookie-consent', cookieConsentRoute);
app.use('/api/analytics', analyticsRoute);
app.use('/api/captcha', captchRoute);
app.use('/api/branding',brandingRoute)
app.use('/api/upload-attempts', uploadAttemptRoutes);

/* Utils Route */
app.use("/api/engagement",engagmentTrackingRoute)
app.use('/api/blogs', blogRoutes)

app.use('/api/v1/verify-email',emailVerifyRoute);

app.use('/api/admin/email', adminEmailRoute);
app.use('/api/admin/auth', adminAuthRoute);
app.use('/api/admin/dashboard', adminDashboardRoute);
app.use('/api/admin/files', adminFilesRoute);
app.use('/api/admin/live-share', adminLiveShareRoute);
app.use('/api/admin/media',adminMediaRoutes)
app.use("/api/downloads",downloadRoute)
app.use('/api/admin/uploads-attempts', adminUploadAttemptRoutes);
app.use("/api/admin/newsletter", newsletterRoutes);

app.use(compression());

app.post('/api/v1/log-client-error',(req,res)=>{
	const { message, time } = req.body;
	logger.error(`[FRONT-END-CLIENT-ERROR] ${time}: ${message}`);
	res.sendStatus(200);
})

app.use('/api/files', express.static(UPLOAD_DIR, {
	maxAge: '30d',
	etag: true,
	lastModified: true,
	setHeaders: (res) => {
		res.setHeader('Cache-Control', 'public, max-age=2592000');
	},
}));

app.get('/api/health-check',(req,res)=>{
    res.status(200).json({
        message: "Server is running"
    })
})



// Error Handler (should be last)
app.use((err, req, res, next) => {
	logger.error("❗Server Error:" + err.message);
	res.status(500).json({ success: false, message: err.message || 'Internal Server Error' });
});

// DB + Server Init
const startServer = async () => {
	try {
		await connectToDb();
		// await fixIndexes();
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
