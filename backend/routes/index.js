import express from 'express';
import activityRoute from './activity.route.js';
import logger from '../lib/winston.utils.js';
import downloadRoute from './download.route.js';
import authRoute from './auth.route.js';
import uploadRoute from './uploading.route.js';
import subscribeRoute from './subscribe.route.js';
import settingRoute from './site.settings.route.js';
import brandingRoute from './branding.route.js';
import homePageRoute from './homepage.content.route.js';
import legalRoute from './legal.route.js';
import contactManagementRoute from './contactManagement.route.js';
import cookieConsentRoute from './cookieConsent.route.js';
import analyticsRoute from './analytics.route.js';
import blogRoutes from './blog.route.js';
import adminRegisterRoute from './admin-routes/index.js';
import engagmentTrackingRoute from './engagement.routes.js';
import uploadAttemptRoutes from './uploadAttempt.routes.js';
import emailVerifyRoute from './emailVerify.route.js';
import paymentRoute from './webhook.payment.route.js';
import pricingRoute from './pricing.route.js'
import updatesRoute from './updates.route.js';
import workspaceRoute from './workspace.route.js';


export function registerRoutes(app) {
	const routes = [
		['/api/activity', activityRoute],
		['/api/auth', authRoute],
		['/api/upload', uploadRoute],
		['/api/subscription', subscribeRoute],
		['/api/settings', settingRoute],
		['/api/homepage', homePageRoute],
		['/api/legal', legalRoute],
		['/api/contact-management', contactManagementRoute],
		['/api/cookie-consent', cookieConsentRoute],
		['/api/analytics', analyticsRoute],
		['/api/branding', brandingRoute],
		['/api/upload-attempts', uploadAttemptRoutes],
		['/api/engagement', engagmentTrackingRoute],
		['/api/blogs', blogRoutes],
		['/api/webhooks', paymentRoute],
		['/api/pricing', pricingRoute],
		['/api/updates', updatesRoute],
		['/api/workspaces', workspaceRoute],
		['/api/downloads', downloadRoute],
		['/api/verify-email', emailVerifyRoute],
		['/api/admin', adminRegisterRoute],
	];

	for (const [path, route] of routes) {
		if (!route) {
			throw new Error(`Route for path ${path} is undefined`);
		}
		app.use(path, route);
	}
}
export function registerProcessHandlers() {
	process.on('unhandledRejection', (reason) => {
		logger.error('Unhandled Rejection:', reason);
	});

	process.on('uncaughtException', (error) => {
		logger.error('Uncaught Exception:', error);
		process.exit(1);
	});
}
