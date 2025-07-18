// auth.config.js
import passport from 'passport';
import GitHubStrategy from 'passport-github2';
import dotenv from 'dotenv';
dotenv.config();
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
