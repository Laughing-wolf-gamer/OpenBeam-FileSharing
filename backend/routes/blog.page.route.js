import express from 'express';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { Blog } from '../models/blog.model.js';
import LegalSettings from '../models/legal.modal.js';
import { renderBlogHtml } from '../lib/blogHtml.js';

export const frontendBuildDir = process.env.FRONTEND_BUILD_DIR
    ? path.resolve(process.env.FRONTEND_BUILD_DIR)
    : fileURLToPath(new URL('../../frontend/build/', import.meta.url));

const router = express.Router();
router.get(['/', '/:slug'], async (req, res, next) => {
    try {
        // Use the built shell, including its exact hashed JS/CSS asset names.
        const template = await readFile(path.join(frontendBuildDir, 'index.html'), 'utf8');
        const baseUrl = process.env.CLIENT_URL || 'https://openbeam.cloud';
        let post;
        let posts = [];
        let seo = {};
        if (req.params.slug) {
            post = await Blog.findOne({ slug: req.params.slug, status: 'published' }).lean();
        } else {
            const [items, settings] = await Promise.all([
                Blog.find({ status: 'published' }).select('title slug excerpt').sort({ publishedAt: -1 }).limit(12).lean(),
                LegalSettings.findOne().select('seo.BlogPageSeo').lean(),
            ]);
            posts = items;
            seo = settings?.seo?.BlogPageSeo || {};
        }
        const notFound = Boolean(req.params.slug && !post);
        res.status(notFound ? 404 : 200).type('html');
        res.set('Cache-Control', 'public, max-age=0, must-revalidate');
        res.send(renderBlogHtml(template, { baseUrl, post, posts, seo, notFound }));
    } catch (error) {
        next(error);
    }
});
export default router;
