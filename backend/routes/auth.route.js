/* import express from 'express';
import passport from 'passport';
import { authenticateGithub, getGithubUser, getUser, logInUser, registerUser, updatePassword, updateUser } from '../controllers/auth.controller.js';
import { verifyLoginToken } from '../middleware/authentication.Middleware.js';
import { loginLimiter } from '../lib/other.utils.js';

const router = express.Router();
function ensureAuth(req, res, next) {
	if (req.isAuthenticated()) {
		return next();
	}
	res.status(401).json({	success: false, message: 'Not authenticated' });
}
router.post('/register',loginLimiter,registerUser);
router.post('/login',loginLimiter,logInUser);

router.get('/github', passport.authenticate('github', { scope: ['user:email'] }));
router.get('/github/callback', passport.authenticate('github', {
	failureRedirect: '/login',
	session: true,
}), authenticateGithub);
router.get('/logout', (req, res, next) => {
	req.logout(err => {
		if (err) return next(err);

		// Destroy the session completely
		req.session.destroy(() => {
			res.clearCookie('connect.sid'); // default cookie name used by express-session
			res.redirect(`${process.env.CLIENT_URL}/login`); // or respond with JSON
		});
	});
});
router.get('/github/get-user', ensureAuth,getGithubUser);
router.use(verifyLoginToken);
router.get('/get-user',getUser);

router.put('/update-user',updateUser);
router.put('/update-password',updatePassword)
export default router; */

import express from 'express';
import passport from 'passport';
import {
	authenticateGithub,
	getGithubUser,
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

import { requireAuth, verifyLoginToken } from '../middleware/authentication.Middleware.js';
import { loginLimiter } from '../lib/other.utils.js';

const router = express.Router();

function ensureAuth(req, res, next) {
	if (req.isAuthenticated?.()) return next();
	return res.status(401).json({ success: false, message: 'Not authenticated' });
}

/// google auth routes can be added here in future
router.post('/google',loginLimiter,logInUsingGoogle);

router.post('/register', loginLimiter, registerUser);
router.post('/login', loginLimiter, logInUser);
router.post('/forgot-password', requestPasswordReset);
router.post('/verify-reset-otp', verifyPasswordResetOtp);
router.post('/reset-password', finalizePasswordReset);

router.get('/github', passport.authenticate('github', { scope: ['user:email'] }));

router.get(
	'/github/callback',
	passport.authenticate('github', {
		failureRedirect: `${process.env.CLIENT_URL}/login`,
		session: false,
	}),
	authenticateGithub
);

router.get('/logout', (req, res, next) => {
	req.logout?.(err => {
		if (err) return next(err);
		req.session?.destroy(() => {
			res.clearCookie('connect.sid');
			res.redirect(`${process.env.CLIENT_URL}/login`);
		});
	});
});

router.get('/github/get-user', ensureAuth, getGithubUser);
router.get('/github/me', requireAuth, getUser);


router.use(verifyLoginToken);
router.get('/get-user', getUser);
router.put('/update-user', updateUser);
router.put('/update-password', updatePassword);
router.post('/generate-dropzone', generateDropZoneId);
router.put('/update-user-settings', updateUserSettings);
export default router;
