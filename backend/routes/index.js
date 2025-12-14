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
export function registerRoutes(app, UPLOAD_DIR) {
    /* app.use('/api/files', express.static(UPLOAD_DIR, {
        maxAge: '365d', // 1 year
        etag: true,
        lastModified: true,
        setHeaders: (res) => {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        },
    })); */

    app.use('/api/auth', authRoute);
    app.use('/api/upload', uploadRoute);
    app.use('/api/subscription', subscribeRoute);
    app.use('/api/settings', settingRoute);
    app.use('/api/homepage', homePageRoute);
    app.use('/api/legal', legalRoute);
    app.use('/api/contact-management', contactManagementRoute);
    app.use('/api/cookie-consent', cookieConsentRoute);
    app.use('/api/analytics', analyticsRoute);
    app.use('/api/captcha', captchRoute);
    app.use('/api/branding', brandingRoute);
    app.use('/api/upload-attempts', uploadAttemptRoutes);
    app.use('/api/engagement', engagmentTrackingRoute);
    app.use('/api/blogs', blogRoutes);
    app.use('/api/v1/verify-email', emailVerifyRoute);
	app.use('/api/webhooks',paymentRoute);
    app.use('/api/pricing', pricingRoute);

	app.use('/api/admin/payment-features', adminPaymentFeaturesRoute);
	app.use("/api/admin/pricing",adminPricingRoute)
    app.use('/api/admin/email', adminEmailRoute);
    app.use('/api/admin/auth', adminAuthRoute);
    app.use('/api/admin/dashboard', adminDashboardRoute);
    app.use('/api/admin/files', adminFilesRoute);
    app.use('/api/admin/live-share', adminLiveShareRoute);
    app.use('/api/admin/media', adminMediaRoutes);
    app.use('/api/downloads', downloadRoute);
    app.use('/api/admin/uploads-attempts', adminUploadAttemptRoutes);
    app.use('/api/admin/newsletter', newsletterRoutes);
}