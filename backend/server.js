import express from 'express';
import http from 'http';
import "dotenv/config";
import path from 'path';
import { fileURLToPath } from 'url';

import { connectToDb } from './lib/connectDB.js';
import { UPLOAD_DIR } from './middleware/uploader.middleware.js';
import { initSocketServer } from './lib/socket.controller.js';
import { allowedOrigins } from './lib/other.utils.js';
import { startKeepAlive } from './lib/utils/keepAlive.utils.js';
// import './lib/cleanupExpiredFiles.js';
import logger from './lib/winston.utils.js';

import { applyMiddlewares } from './middleware/index.js';
import { registerProcessHandlers, registerRoutes } from './routes/index.js';
// import { startCleanupScheduler } from './lib/cleanupScheduler.js';
// import { startNewsletterCronJob } from './lib/newsletterCron.js';


import './lib/connectRed.js';
import { Blog } from './models/blog.model.js';
import File  from './models/File.model.js';

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);



// startCleanupScheduler(__dirname, logger);

app.get('/robots.txt', (req, res) => {
    res.type('text/plain');

    res.send(`
User-agent: *
Allow: /

Disallow: /api/
Disallow: /uploads/
Disallow: /private/

Sitemap: ${process.env.CLIENT_URL}/sitemap.xml
    `);
});
app.get('/sitemap.xml', async (req, res) => {
    try {
        res.header('Content-Type', 'application/xml');
        const baseUrl = process.env.CLIENT_URL;
        const blogs = await Blog.find({ status: "published" }).select('slug updatedAt createdAt');
		const files = await File.find({ encrypted: false, password: { $exists: false } }).select('fileId updatedAt createdAt');
        const staticUrls = [
            {
                loc: '/blog',
                changefreq: 'daily',
                priority: '0.9',
				lastmod: blogs.length > 0 ? blogs.reduce((latest, blog) => {
					const blogDate = blog.updatedAt || blog.createdAt;
					return blogDate > latest ? blogDate : latest;
				}, new Date(0)) : new Date()
            },
			{
				loc: '/upload',
				changefreq: 'weekly',
				priority: '0.8',
				lastmod: files.length > 0 ? files.reduce((latest, file) => {
					const fileDate = file.updatedAt || file.createdAt;
					return fileDate > latest ? fileDate : latest;
				}, new Date(0)) : new Date()

			}
        ];


        const blogUrls = blogs.map(blog => ({
            loc: `/blog/${blog.slug}`,
            lastmod: blog.updatedAt || blog.createdAt,
            changefreq: 'weekly',
            priority: '0.8'
        }));
		const fileUrls = files.map(file => ({
			loc: `/share/${file.fileId}`,
			lastmod: file.updatedAt || file.createdAt,
			changefreq: 'weekly',
			priority: '0.7'
		}));

        const allUrls = [...staticUrls, ...blogUrls, ...fileUrls];

        const xml = `<?xml version="1.0" encoding="UTF-8"?>
			<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
			${allUrls.map(url => `
				<url>
					<loc>${baseUrl}${url.loc}</loc>
					<lastmod>${new Date(url.lastmod || Date.now()).toISOString()}</lastmod>
					<changefreq>${url.changefreq}</changefreq>
					<priority>${url.priority}</priority>
				</url>
			`).join('')}
			</urlset>`;

        res.send(xml);

    } catch (error) {
        logger.error("Sitemap generation failed:", error);
        res.sendStatus(500);
    }
});
applyMiddlewares(app,UPLOAD_DIR);
registerRoutes(app, UPLOAD_DIR);
registerProcessHandlers();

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

    logger.error(`Server Error: ${err.message}`, {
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
        server.timeout = 30 * 60 * 1000;
        try {
            startKeepAlive(`${process.env.API_URL}/api/health-check`)
        } catch (error) {
            logger.error("Failed to start keep-alive:", error.message);
        }
        // Start newsletter cron job
        // startNewsletterCronJob();
    } catch (err) {
        logger.error("Failed to start server:" + err.message);
        process.exit(1);
    }
};

startServer();
