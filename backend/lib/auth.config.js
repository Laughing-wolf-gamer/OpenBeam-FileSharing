// auth.config.js
import passport from 'passport';
import GitHubStrategy from 'passport-github2';
import dotenv from 'dotenv';
import {google} from 'googleapis';
dotenv.config();
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
// const GOOGLE_CALLBACK_URL = `${process.env.API_URL}/api/auth/google/callback`;
passport.use(new GitHubStrategy(
	{
		clientID: process.env.GITHUB_CLIENT_ID,
		clientSecret: process.env.GITHUB_CLIENT_SECRET, // ❌ FIXED typo: SECRETE → SECRET
		callbackURL: `${process.env.API_URL}/api/auth/github/callback`, // ✅ Use full URL, not relative
	},
	(accessToken, refreshToken, profile, done) => {
		// 👉 Save user or fetch from DB
		return done(null, profile);
	}
));


// Required to store user info in session
passport.serializeUser((user, done) => {
  	done(null, user);
});

passport.deserializeUser((obj, done) => {
  	done(null, obj);
});
export const oAuthGoogleClient = new google.auth.OAuth2(
	GOOGLE_CLIENT_ID,
	GOOGLE_CLIENT_SECRET,
	// GOOGLE_CALLBACK_URL
);
export const oauth2 = google.oauth2({
	auth: oAuthGoogleClient,
	version: 'v2',
})
