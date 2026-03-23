import express from 'express';
// import cookieParser from 'cookie-parser';
import passport from 'passport';
import {
	authenticateGithub,
	// getGithubUser,
	getUser,
	logInUser,
	registerUser,
	updatePassword,
	updateUser,
	requestPasswordReset,
	verifyPasswordResetOtp,
	finalizePasswordReset,
	generateDropZoneId,
	updateUserSettings,
	logInUsingGoogle,
	refreshSession,
	logout,
} from '../controllers/auth.controller.js';

import { verifyLoginToken, requireAuth } from '../middleware/authentication.Middleware.js';
import {
  loginLimiter,
  oauthLimiter,
  dropzoneLimiter,
  createLimiter,
} from '../lib/other.utils.js';
import { safe } from '../lib/utils/keepAlive.utils.js';

const router = express.Router();

router.post('/google', loginLimiter, safe(logInUsingGoogle));
router.post('/register', loginLimiter, safe(registerUser));
router.post('/login', loginLimiter, safe(logInUser));
router.post('/refresh', safe(refreshSession));
router.post('/logout', safe(logout));

// Password reset (rate-limited)
router.post('/forgot-password', oauthLimiter, safe(requestPasswordReset));
router.post('/verify-reset-otp', oauthLimiter, safe(verifyPasswordResetOtp));
router.post('/reset-password', oauthLimiter, safe(finalizePasswordReset));

// GitHub OAuth (rate-limited)
// router.get('/github', oauthLimiter, passport.authenticate('github', { scope: ['user:email'] }));
router.get(
	'/github',
	oauthLimiter,
	passport.authenticate('github', { scope: ['user:email'], session: false })
);
router.get(
	'/github/callback',
	oauthLimiter,
	passport.authenticate('github', { failureRedirect: `${process.env.CLIENT_URL}/login`, session: false }),
	authenticateGithub
);
router.use(verifyLoginToken);
router.get('/github/me',verifyLoginToken, safe(getUser));
router.get('/get-user',verifyLoginToken, requireAuth, safe(getUser));

router.put('/update-user', verifyLoginToken, requireAuth, safe(updateUser));
router.put('/update-password', verifyLoginToken, requireAuth, safe(updatePassword));

// Needed limiter: dropzone generation can be abused
router.post('/generate-dropzone',verifyLoginToken, dropzoneLimiter, safe(generateDropZoneId));
router.put('/update-user-settings', verifyLoginToken, requireAuth, safe(updateUserSettings));

export default router;
