// server.js
import express from 'express';
import cors from 'cors';
import http from 'http';
import authRoute from './routes/auth.route.js';
import uploadRoute from './routes/uploading.route.js'
import subscribeRoute from './routes/subscribe.route.js'

import adminAuthRoute from './routes/admin-routes/auth.route.js';
import adminDashboardRoute from './routes/admin-routes/dashboard.route.js'
import adminFilesRoute from './routes/admin-routes/files.route.js'
import siteSettingsRoute from './routes/admin-routes/site.settings.route.js'

import { connectToDb } from './lib/connectDB.js';
import { UPLOAD_DIR } from './lib/multer.utils.js';
import './lib/cleanupExpiredFiles.js';
import dotenv from 'dotenv';
import { initSocketServer } from './lib/socket.controller.js';
dotenv.config();
const PORT = process.env.PORT || 5000
const app = express();
const server = http.createServer(app); // 👉 Use raw HTTP server
app.use(express.json({ limit: '10gb' }));
app.use(express.urlencoded({ limit: '10gb', extended: true }));

const allowedOrigins = [
    process.env.API_URL,
    process.env.CLIENT_URL,
    process.env.ADMIN_CLIENT_URL,
];

app.use(
    cors({
        origin: (origin, callback) => {
            if (!origin) return callback(null, true);
            if (allowedOrigins.includes(origin)) {
				return callback(null, true);
			}
			console.log("❌ Origin not allowed:", origin);
			callback(new Error('Not allowed by CORS'));
        },
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
        allowedHeaders: [
			'Content-Type',
			'Authorization',
			'Cache-Control',
			'Expires',
			'Pragma',
			'x-forwarded-for',
			'total-chunks', // ✅ Add this
			'chunk-number',
			'file-id',
            'x-cancel'
		],
        credentials: true, // Allow credentials like cookies
    })
);
app.use('/api/auth',authRoute)
app.use('/api/upload',uploadRoute)
app.use('/api/subscription',subscribeRoute)

app.use('/api/admin/auth',adminAuthRoute)
app.use('/api/admin/dashboard',adminDashboardRoute)
app.use('/api/admin/files',adminFilesRoute)

app.use('/api/admin/settings',siteSettingsRoute)

// Serve uploaded files
app.use('/api/files', express.static(UPLOAD_DIR));

app.use((error, req, res, next) => {
	console.error("Server Error:", error);
	res.status(500).json({ success: false, message: error.message || 'Internal Server Error' });
});
connectToDb().then(()=>{
    initSocketServer(server, allowedOrigins);
	app.listen(PORT, () => console.log('Server listening on port 5000'));
})
