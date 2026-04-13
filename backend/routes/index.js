import express from 'express';
import downloadRoute from './download.route.js';
import authRoute from './auth.route.js';
import uploadRoute from './uploading.route.js';
import subscribeRoute from './subscribe.route.js';
import captchRoute from './captcha.route.js';
import adminMediaRoutes from './admin-routes/admin.media.route.js';
import adminAuthRoute from './admin-routes/auth.route.js';
import adminDashboardRoute from './admin-routes/dashboard.route.js';
import adminFilesRoute from './admin-routes/files.route.js';
import adminLiveShareRoute from './admin-routes/liveShare.route.js';
import adminEmailRoute from './admin-routes/admin.email.route.js';
import adminUploadAttemptRoutes from './admin-routes/uploadAttempts.routes.js';
import settingRoute from './site.settings.route.js';
import brandingRoute from './branding.route.js';
import homePageRoute from './homepage.content.route.js';
import legalRoute from './legal.route.js';
import contactManagementRoute from './contactManagement.route.js';
import cookieConsentRoute from './cookieConsent.route.js';
import analyticsRoute from './analytics.route.js';
import blogRoutes from './blog.route.js';
import engagmentTrackingRoute from './engagement.routes.js';
import uploadAttemptRoutes from './uploadAttempt.routes.js';
import newsletterRoutes from './newsletter.routes.js';
import emailVerifyRoute from './emailVerify.route.js';
import paymentRoute from './webhook.payment.route.js';
import pricingRoute from './pricing.route.js'
import adminPricingRoute from './admin-routes/admin.pricing.route.js';
import adminPaymentFeaturesRoute from './admin-routes/admin.payment-features.route.js';
import adminLogsRoute from './admin-routes/admin.logs.route.js';
import updatesRoute from './updates.route.js';
import logger from '../lib/winston.utils.js';
export function registerRoutes(app) {
	const routes = [
		['/api/auth', authRoute],
		['/api/upload', uploadRoute],
		['/api/subscription', subscribeRoute],
		['/api/settings', settingRoute],
		['/api/homepage', homePageRoute],
		['/api/legal', legalRoute],
		['/api/contact-management', contactManagementRoute],
		['/api/cookie-consent', cookieConsentRoute],
		['/api/analytics', analyticsRoute],
		['/api/captcha', captchRoute],
		['/api/branding', brandingRoute],
		['/api/upload-attempts', uploadAttemptRoutes],
		['/api/engagement', engagmentTrackingRoute],
		['/api/blogs', blogRoutes],
		['/api/v1/verify-email', emailVerifyRoute],
		['/api/webhooks', paymentRoute],
		['/api/pricing', pricingRoute],
		['/api/admin/payment-features', adminPaymentFeaturesRoute],
		['/api/admin/pricing', adminPricingRoute],
		['/api/admin/email', adminEmailRoute],
		['/api/admin/auth', adminAuthRoute],
		['/api/admin/dashboard', adminDashboardRoute],
		['/api/admin/logs', adminLogsRoute],
		['/api/admin/files', adminFilesRoute],
		['/api/admin/live-share', adminLiveShareRoute],
		['/api/admin/media', adminMediaRoutes],
		['/api/updates', updatesRoute],
		['/api/downloads', downloadRoute],
		['/api/admin/uploads-attempts', adminUploadAttemptRoutes],
		['/api/admin/newsletter', newsletterRoutes],
	];

	for (const [path, route] of routes) {
		if (!route) {
			throw new Error(`Route for path ${path} is undefined`);
		}
		app.use(path, route);
	}
	process.on('unhandledRejection', (reason, promise) => {
		logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
	});
	process.on('uncaughtException', (error) => {
		logger.error('Uncaught Exception:', error);
	});
}