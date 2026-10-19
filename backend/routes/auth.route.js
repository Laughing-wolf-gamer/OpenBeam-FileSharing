import { signupRateLimit, requireTurnstile } from '../lib/signupProtection.js';
import express from 'express';
import passport from 'passport';
import {
	authenticateGithub,
	verifySignupEmail,
	resendSignupVerification,
	getUser,
	logInUser,
	registerUser,
	updatePassword,
	updateUser,
	requestPasswordReset,
	verifyPasswordResetOtp,
	finalizePasswordReset,
	updateUserSettings,
	logInUsingGoogle,
	refreshSession,
	logout,
	getUserTokens,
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
router.post('/register', signupRateLimit('register', 5, 3600), requireTurnstile, safe(registerUser));
router.post('/login', loginLimiter, safe(logInUser));
router.post('/refresh', safe(refreshSession));


router.post('/forgot-password', oauthLimiter, safe(requestPasswordReset));
router.post('/verify-reset-otp', oauthLimiter, safe(verifyPasswordResetOtp));
router.post('/reset-password', oauthLimiter, safe(finalizePasswordReset));

router.get(
	'/github',
	(req, res, next) => {
		const { referrerId } = req.query;
		if (typeof referrerId === 'string' && /^[a-f\d]{24}$/i.test(referrerId)) {
			res.cookie('ob_referral', referrerId, {
				httpOnly: true,
				secure: process.env.NODE_ENV === 'production',
				sameSite: 'lax',
				maxAge: 10 * 60 * 1000,
			});
		}
		next();
	},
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
router.post('/verify-email', signupRateLimit('verify-email', 10, 900), safe(verifySignupEmail));
router.post('/resend-verification', signupRateLimit('resend-email', 3, 3600), safe(resendSignupVerification));
router.post('/logout', safe(logout));
router.get('/github/me',createLimiter({
	windowMs: 60_000, // 1 min
	max: 5,
	message: 'We are processing too many requests. Please try after some time.',
}),verifyLoginToken, safe(getUser));
router.get('/get-user',verifyLoginToken, requireAuth, safe(getUser));
router.get('/tokens', verifyLoginToken, requireAuth, safe(getUserTokens));

router.put('/update-user', verifyLoginToken, requireAuth, safe(updateUser));
router.put('/update-password', verifyLoginToken, requireAuth, safe(updatePassword));

router.put('/update-user-settings', verifyLoginToken, requireAuth, safe(updateUserSettings));

export default router;
