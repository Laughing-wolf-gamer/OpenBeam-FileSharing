import fetch from "node-fetch";

import 'dotenv/config';
import logger from './winston.utils.js';

export const pingGoogleSitemap = async () => {
	if(process.env.NODE_ENV !== "production") return;
	if (!process.env.CLIENT_URL) return;

	const pingUrl = `https://www.google.com/ping?sitemap=${encodeURIComponent(
		`${process.env.CLIENT_URL}/sitemap.xml`
	)}`;

	try {
		const res = await fetch(pingUrl);
		if (!res.ok) {
			logger.warn("Google sitemap ping failed:", res.status, await res.text());
		}
	} catch (err) {
		logger.warn("Google sitemap ping error:", err.message);
	}
};
