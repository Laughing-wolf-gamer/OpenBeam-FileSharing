
import { generateKeyPairSync } from 'crypto';
import "dotenv/config";
import Settings from '../models/site.settings.model.js';
import rateLimit from 'express-rate-limit';
import redis from './connectRed.js';
import logger from './winston.utils.js';
import { sendEmail } from './email.controller.js';

export function sanitizePath(p) {
	return p.replace(/[^\w\s\-./]/g, '').replace(/\.\.[/\\]/g, '').replace(/^[/\\]/, '');
}
export const getAvatarUrl = (name,gender = "male") => {
	const encoded = encodeURIComponent(name.trim());
	const style = 'pixel-art'; // or 'notionists'
	const querys = `accessories=eyepatch,sunglasses,wayfarers`
	return `https://api.dicebear.com/9.x/${style}/svg?seed=${encoded}&gender=${gender}`;
};
export const generateStructuredData = (seo = {}) => {
    const socialLinks = [
        seo.facebook,
        seo.twitter,
        seo.instagram,
        seo.linkedin,
        seo.github,
        seo.reddit
    ].filter(Boolean);

    const siteUrl =
        process.env.FRONTEND_URL || "";

    return {
        "@context": "https://schema.org",

        "@graph": [

            {
                "@type": "Organization",

                name:
                    seo.siteTitle || "",

                url:
                    siteUrl,

                logo:
                    seo.metaImage || "",

                description:
                    seo.siteDescription || "",

                sameAs:
                    socialLinks
            },

            {
                "@type": "WebSite",

                name:
                    seo.siteTitle || "",

                url:
                    siteUrl,

                description:
                    seo.siteDescription || "",

                potentialAction: {
                    "@type":
                        "SearchAction",

                    target:
                        `${siteUrl}/search?q={search_term_string}`,

                    "query-input":
                        "required name=search_term_string"
                }
            }

        ]
    };
};
export const loginLimiter = rateLimit({
    windowMs: 2 * 60 * 1000,
    max: Number(process.env.MAX_ATTEMPTS),
    message: {
        success: false,
        message: 'Too many login attempts from this IP, please try again after 15 minutes',
    },
    standardHeaders: true,
    legacyHeaders: false,
});

export const createLimiter = ({ windowMs = 60_000, max = 60, message = 'Too many requests, please try again later.' } = {}) =>
	rateLimit({
		windowMs,
		max,
		standardHeaders: true,
		legacyHeaders: false,
		message: { success: false, message },
});
export const downloadDataLimiter = createLimiter({
	windowMs: 60_000,
	max: 20,
	message: 'Too many download data requests. Please try again later.',
});

// Focused limiters for specific routes
export const oauthLimiter = createLimiter({
	windowMs: 60_000,
	max: 10,
	message: 'Too many OAuth requests. Please retry in a minute.',
});

export const profileReadLimiter = createLimiter({
  windowMs: 30_000,
  max: 30,
  message: 'Profile requests throttled. Slow down a bit.',
});

export const profileWriteLimiter = createLimiter({
  windowMs: 5 * 60_000, // 5 min
  max: 20,
  message: 'Too many profile changes. Please try again later.',
});

export const dropzoneLimiter = createLimiter({
  windowMs: 2 * 60_000, // 2 min
  max: 30,
  message: 'Too many dropzone generations. Please try again later.',
});

export const settingsWriteLimiter = createLimiter({
  windowMs: 5 * 60_000, // 5 min
  max: 20,
  message: 'Too many settings updates. Please try again later.',
});

// Event spam limiter (analytics/engagement)
export const eventLimiter = createLimiter({
  windowMs: 60_000, // 1 min
  max: 30,
  message: 'Too many events. Please slow down.',
});

// Blog metric limiter
export const metricLimiter = createLimiter({
  windowMs: 60_000, // 1 min
  max: 10,
  message: 'Too many metric updates. Try again later.',
});

// Access request limiter (downloads)
export const accessRequestLimiter = createLimiter({
  windowMs: 60_000, // 1 min
  max: 15,
  message: 'Too many access requests. Please try again shortly.',
});


export function fillTemplate(template, data) {
    return template.replace(/{(\w+)}/g, (_, key) => data[key] || '');
}
export const sendauthEmail = async(user,req) => {
	const{
		branding,
		emailTemplate,
	} = await getSettingsFull();
	if(!emailTemplate){
		logger.warn("No email template found for auth email, skipping send.");
		return;
	}
	const{
		authLoginEmailTemplate
	} = emailTemplate;
	if(!authLoginEmailTemplate){
		logger.warn("No auth login email template found, skipping send.");
		return;
	}

	const data = {
		name: user.name,
		device: req.useragent?.platform || 'Unknown Device',
		location: req.ip || 'Unknown Location',
		time: new Date().toLocaleString('en-US', { timeZone: 'UTC', hour12: true }),
	};
	const template = fillTemplate(authLoginEmailTemplate, data);
	sendEmail(user.email, `${branding?.siteName || 'FileShare'} - Welcome!`,"",template);
}
export const getSettingsFull = async()=>{
	const cached = await redis.get('site_settings_full');
	if(cached) return JSON.parse(cached);	
	const settings = await Settings.findOne({}).select("-__v -_id");
	if(settings){
		redis.set('site_settings_full', JSON.stringify(settings), 'EX', 60); // cache for 60 seconds
	}
	return settings;
}
export const getExpiresTime = (expiration) => {
	const nowMs = Date.now();

	const secondsMap = {
		'1s': 1,
		'2s': 2,
		'10s': 10,
		'30s': 30,
		'60s': 60,
	};

	const minuteMap = {
		'1m': 1,
		'2m': 2,
		'10m': 10,
		'30m': 30,
		'60m': 60,
	};

	let addMs = 0;

	if (secondsMap[expiration]) {
		addMs = secondsMap[expiration] * 1000;
	} 
	else if (minuteMap[expiration]) {
		addMs = minuteMap[expiration] * 60 * 1000;
	} 
	else {
		const days = parseInt(expiration, 10);
		if (!isNaN(days)) {
			addMs = days * 24 * 60 * 60 * 1000;
		} else {
			throw new Error(`Invalid expiration value: ${expiration}`);
		}
	}

	return new Date(nowMs + addMs); // UTC-safe
};
export const buildTree = (files) => {
	const root = [];
	const pathMap = new Map();

	let totalSize = 0;

	const sortedFiles = [...files].sort((a, b) =>
		a.folderPath.localeCompare(b.folderPath)
	);

	for (const file of sortedFiles) {
		const parts = file.folderPath.split("/");

		let currentParent = root;
		let currentPath = "";

		for (let i = 0; i < parts.length; i++) {
			const part = parts[i];
			const isLast = i === parts.length - 1;

			currentPath = currentPath
				? `${currentPath}/${part}`
				: part;

			let node = pathMap.get(currentPath);

			if (!node) {
				node = isLast
					? {
							type: "file",
							name: part,
							size: file.size
					  }
					: {
							type: "folder",
							name: part,
							children: []
					  };

				pathMap.set(currentPath, node);

				currentParent.push(node);

				if (isLast && file.size) {
					totalSize += file.size;
				}
			}

			if (!isLast) {
				currentParent = node.children;
			}
		}
	}

	return {
		tree: root,
		totalSize
	};
};
export const clearBlogCache = async (slug) => {
	try {
		if (slug) {
			await redis.del(`blog:${slug}`);
		}

		const keys = await redis.keys("blogList:*");

		if (keys.length) {
			await redis.del(keys);
		}

	} catch (err) {
		console.error("Cache clear error:", err);
	}
};
export const generateId = () => {
  return Math.random().toString(36).substring(2, 15) + 
         Math.random().toString(36).substring(2, 15);
};
export const sanitizeFilename = (name) => {
	if (typeof name !== 'string') return '';
	// Trim, collapse inner whitespace to single hyphens, remove invalid chars
	const trimmed = name.trim();
	// Replace all whitespace runs with a single hyphen
	let cleaned = trimmed.replace(/\s+/g, '-');
	// Remove characters not allowed in filenames on most OSes
	cleaned = cleaned.replace(/[<>:"/\\|?*\x00-\x1F]/g, '');
	// Prevent leading/trailing dots and multiple consecutive dots
	cleaned = cleaned.replace(/^\.+|\.+$/g, '').replace(/\.{2,}/g, '.');
	// Limit length to a sane value
	return cleaned.slice(0, 255);
};
export function normalizeCustomLink(slug) {
    if (!slug || typeof slug !== 'string') return null;
    const s = slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, '');
    if (s.length < 3 || s.length > 64) return null;
    const reserved = new Set(['api','download','downloads','files','c','d','auth','admin']);
    return reserved.has(s) ? null : s;
}
export const allowedOrigins = [
    process.env.API_URL,
    process.env.CLIENT_URL,
    process.env.CLIENT_URL_WWW,
    process.env.ADMIN_CLIENT_URL,
];
