import { escape } from './lib/publicHtml.js';
import { seoRevision, trackSeoChanges } from './lib/seoRevision.js';
import express from 'express';
import http from 'http';
import "dotenv/config";
import path from 'path';
import { fileURLToPath } from 'url';

import { connectToDb, fixIndexes } from './lib/connectDB.js';
import { UPLOAD_DIR } from './middleware/uploader.middleware.js';
import { initSocketServer } from './lib/socket.controller.js';
import { allowedOrigins } from './lib/other.utils.js';
import { startKeepAlive } from './lib/utils/keepAlive.utils.js';
import { startExpiryReminders } from './lib/expiryReminders.js';
// import './lib/cleanupExpiredFiles.js';
import logger from './lib/winston.utils.js';

import { applyMiddlewares } from './middleware/index.js';
import { registerProcessHandlers, registerRoutes } from './routes/index.js';
// import { startCleanupScheduler } from './lib/cleanupScheduler.js';
// import { startNewsletterCronJob } from './lib/newsletterCron.js';


import './lib/connectRed.js';
import { Blog } from './models/blog.model.js';
import blogPageRoutes, { frontendBuildDir } from './routes/blog.page.route.js';

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);



// startCleanupScheduler(__dirname, logger);
app.get('/llms.txt', (req, res) => {
  res.type('text/plain');
  res.send(`
# OpenBeam - Free 100 GB File Sharing

OpenBeam is a free file sharing platform for uploading and sharing files via secure links.

## Features
- File & folder upload
- Expiring links
- Upload Resume support
- Password protection
- File previews
- Folder upload
- Blog & code hosting

## Key URLs
https://openbeam.cloud/upload
https://openbeam.cloud/blog
https://openbeam.cloud/folder-upload

## Notes
- Public files only are accessible without auth
- API routes are restricted
  `);
});
app.get('/llm.json', (req, res) => {
	res.json({
		name: "OpenBeam - Free 100 GB File Sharing",
		description: "Free file sharing platform with secure links and expiring downloads.",
		url: process.env.CLIENT_URL,
		category: "FileSharingApplication",
		useCases: [
			"send large files",
			"send folders with multiple files",
			"temporary file sharing",
			"project asset hosting"
		],
		features: [
			"file upload",
			"file sharing",
			"expiring links",
			"password protection",
			"file preview",
			"folder upload",
			"blog hosting",
		],
		publicRoutes: [
			"/upload",
			"/blog",
			"/folder-upload",
			"/share/:id",
			"/download/:id",
			"/blog/:slug"
		],
		apiAccess: false
	});
});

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
        const blogs = await Blog.find({ status: "published" }).select('slug updatedAt createdAt seo').where('seo.robots').not(/noindex/i);
        const staticUrls = [
			{
				loc: '/',
				changefreq: 'weekly',
				priority: '1.0',

			},
		    {
		        loc: '/blog',
		        changefreq: 'daily',
                priority: '0.9',
				lastmod: blogs.length > 0 ? blogs.reduce((latest, blog) => {
					const blogDate = blog.updatedAt || blog.createdAt;
					return blogDate > latest ? blogDate : latest;
				}, new Date(0)) : undefined
            },
			{
				loc: '/upload',
				changefreq: 'weekly',
				priority: '0.8'
			},
			{ loc: '/folder-upload', changefreq: 'weekly', priority: '0.8' },
			{ loc: '/pricing', changefreq: 'monthly', priority: '0.7' },
			{ loc: '/faq', changefreq: 'monthly', priority: '0.7' },
			{ loc: '/about', changefreq: 'monthly', priority: '0.6' },
			{ loc: '/contact', changefreq: 'monthly', priority: '0.5' },
			{ loc: '/tools', changefreq: 'monthly', priority: '0.6' },
			{ loc: '/privacy-policy', changefreq: 'yearly', priority: '0.3' },
			{ loc: '/terms-of-service', changefreq: 'yearly', priority: '0.3' }
        ];


        const blogUrls = blogs.map(blog => ({
            loc: `/blog/${blog.slug}`,
            lastmod: blog.updatedAt || blog.createdAt,
            changefreq: 'weekly',
            priority: '0.8'
        }));
        const allUrls = [...staticUrls, ...blogUrls];

        const xml = `<?xml version="1.0" encoding="UTF-8"?>
			<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
			${allUrls.map(url => `
				<url>
					<loc>${escape(new URL(url.loc, baseUrl).href)}</loc>
					${url.lastmod ? `<lastmod>${new Date(url.lastmod).toISOString()}</lastmod>` : ''}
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
app.use('/api', trackSeoChanges);
registerRoutes(app, UPLOAD_DIR);
app.use('/blog', blogPageRoutes);
// Assets referenced by the blog HTML when the frontend build is deployed here.
app.use(express.static(frontendBuildDir, { index: false }));
registerProcessHandlers();

app.get('/api/health-check', (req, res) => {
    res.set('Cache-Control', 'no-store').status(200).json({ message: "Server is running", seoRevision: seoRevision() });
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
        startExpiryReminders(process.env.CLIENT_URL);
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
    } catch (err) {
        logger.error("Failed to start server:" + err.message);
        process.exit(1);
    }
};
startServer();
