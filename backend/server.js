// server.js
import express from 'express';
import cors from 'cors';
import http from 'http';
import dotenv from 'dotenv';
dotenv.config();
import helmet from 'helmet';

import session from 'express-session';
import passport from 'passport';
import './lib/auth.config.js'; // import the config

import authRoute from './routes/auth.route.js';
import uploadRoute from './routes/uploading.route.js';
import subscribeRoute from './routes/subscribe.route.js';
import adminAuthRoute from './routes/admin-routes/auth.route.js';
import adminDashboardRoute from './routes/admin-routes/dashboard.route.js';
import adminFilesRoute from './routes/admin-routes/files.route.js';
import settingRoute from './routes/site.settings.route.js';
import homePageRoute from './routes/homepage.content.route.js';
import legalRoute from './routes/legal.route.js';
import contactManagementRoute from './routes/contactManagement.route.js';



import { connectToDb } from './lib/connectDB.js';
import { UPLOAD_DIR } from './lib/multer.utils.js';
import { initSocketServer } from './lib/socket.controller.js';
import './lib/cleanupExpiredFiles.js';
import { loginLimiter } from './lib/other.utils.js';


const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 5000;

const allowedOrigins = [
	process.env.API_URL,
	process.env.CLIENT_URL,
	process.env.ADMIN_CLIENT_URL,
];

// Middleware
app.use(session({
	secret: process.env.SESSION_SECRET,
	resave: false,
	saveUninitialized: false,
	cookie: {
		httpOnly: true,
		secure: process.env.NODE_ENV === 'production',
		sameSite: 'lax',
	},
}));
app.use(passport.initialize());
app.use(passport.session());
app.use(express.json({ limit: '10gb' }));
app.use(express.urlencoded({ limit: '10gb', extended: true }));
app.use(helmet({
  	contentSecurityPolicy: false,
	acion:"sameorigin"
}));

app.use(cors({
	origin: (origin, callback) => {
		if (!origin || allowedOrigins.includes(origin)) {
			return callback(null, true);
		}
		console.warn("❌ CORS Blocked Origin:", origin);
		return callback(new Error('Not allowed by CORS'));
	},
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
		'x-cancel',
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



app.use('/api/admin/auth', adminAuthRoute);
app.use('/api/admin/dashboard', adminDashboardRoute);
app.use('/api/admin/files', adminFilesRoute);

// Serve uploaded files
app.use('/api/files', express.static(UPLOAD_DIR));

// Error Handler (should be last)
app.use((err, req, res, next) => {
	console.error("❗ Server Error:", err);
	res.status(500).json({ success: false, message: err.message || 'Internal Server Error' });
});

// DB + Server Init
const startServer = async () => {
	try {
		await connectToDb();
		initSocketServer(server, allowedOrigins);
		server.listen(PORT, () => {
			console.log(`🚀 Server & Socket.IO is running on http://localhost:${PORT}`);
		});
	} catch (err) {
		console.error("🔥 Failed to start server:", err);
		process.exit(1);
	}
};

startServer();
