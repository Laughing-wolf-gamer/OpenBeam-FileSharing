// auth.config.js
import passport from 'passport';
import GitHubStrategy from 'passport-github2';
import dotenv from 'dotenv';
dotenv.config();
// import GoogleStrategy from 'passport-google-oauth20';

passport.use(new GitHubStrategy({
	clientID: process.env.GITHUB_CLIENT_ID,
	clientSecret: process.env.GITHUB_CLIENT_SECRETE,
	callbackURL: '/api/auth/github/callback',
}, (accessToken, refreshToken, profile, done) => {
	// 👉 Save user or fetch from DB
	return done(null, profile);
}));

/* passport.use(new GoogleStrategy({
	clientID: process.env.GOOGLE_CLIENT_ID,
	clientSecret: process.env.GOOGLE_CLIENT_SECRET,
	callbackURL: '/api/auth/google/callback',
}, (accessToken, refreshToken, profile, done) => {
	return done(null, profile);
})); */

passport.serializeUser((user, done) => {
	done(null, user);
});

passport.deserializeUser((obj, done) => {
	done(null, obj);
});
