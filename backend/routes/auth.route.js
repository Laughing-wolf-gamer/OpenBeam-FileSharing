import express from 'express';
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
} from '../controllers/auth.controller.js';

import { verifyLoginToken } from '../middleware/authentication.Middleware.js';
import {
  loginLimiter,
  oauthLimiter,
  dropzoneLimiter,
  createLimiter,
} from '../lib/other.utils.js';

const router = express.Router();

router.post('/google', loginLimiter, logInUsingGoogle);
router.post('/register', loginLimiter, registerUser);
router.post('/login', loginLimiter, logInUser);

// Password reset (rate-limited)
router.post('/forgot-password', oauthLimiter, requestPasswordReset);
router.post('/verify-reset-otp', oauthLimiter, verifyPasswordResetOtp);
router.post('/reset-password', oauthLimiter, finalizePasswordReset);

// GitHub OAuth (rate-limited)
router.get('/github', oauthLimiter, passport.authenticate('github', { scope: ['user:email'] }));
router.get(
	'/github/callback',
	oauthLimiter,
	passport.authenticate('github', { failureRedirect: `${process.env.CLIENT_URL}/login`, session: false }),
	authenticateGithub
);

// Logout — no limiter needed
router.get('/logout', (req, res, next) => {
	req.logout?.(err => {
		if (err) return next(err);
		req.session?.destroy(() => {
			res.clearCookie('connect.sid');
			res.redirect(`${process.env.CLIENT_URL}/login`);
		});
	});
});

// JWT-protected routes (no read/write limiters here)
router.use(verifyLoginToken);
router.get('/github/me', getUser);
router.get('/get-user', getUser);

router.put('/update-user', updateUser);
router.put('/update-password', updatePassword);

// Needed limiter: dropzone generation can be abused
router.post('/generate-dropzone', dropzoneLimiter, generateDropZoneId);
router.put('/update-user-settings', updateUserSettings);

export default router;
