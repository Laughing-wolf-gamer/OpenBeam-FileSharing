import { signAccessToken, generateRefreshToken, hashRefreshToken } from "../lib/generateJwt.js"
import { fillTemplate, getAvatarUrl, getSettingsFull, sendauthEmail } from "../lib/other.utils.js"
import User from "../models/user.model.js"
import bcrypt from "bcryptjs"
import crypto from 'crypto'
import { sendVerificationEmail, trySendingEmail } from "../lib/email.controller.js";
import Settings from "../models/site.settings.model.js";
import logger from "../lib/winston.utils.js"
import { oauth2, oAuthGoogleClient } from "../lib/auth.config.js"
import redis from "../lib/connectRed.js"
import File from "../models/File.model.js"
import { getEntitlementSnapshotForUser } from '../lib/subscriptionEntitlements.js';

const getReferralOwnerId = async (referrerId) => {
	if (typeof referrerId !== 'string' || !/^[a-f\d]{24}$/i.test(referrerId)) return null;
	return await User.exists({ _id: referrerId }) ? referrerId : null;
};

// Helper to set HttpOnly cookie
function setRefreshCookie(res, token, days = 14) {
    const maxAgeMs = days * 24 * 60 * 60 * 1000;
    res.cookie('refresh_token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        path: '/api/auth/refresh',
        maxAge: maxAgeMs
    });
}

// Rotate refresh token for a user
async function rotateRefresh(user, days = 14) {
    const rt = generateRefreshToken();
    user.refreshTokenHash = hashRefreshToken(rt);
    user.refreshTokenExpiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
    await user.save();
    return rt;
}

export const registerUser = async(req,res)=>{
	const {name,email,password,referrerId} = req.body
	// Enforce auth settings
	const settings = await getSettingsFull()
	if(settings && settings.authSettings && settings.authSettings.allowEmailPassword === false){
		return res.status(403).json({ success:false, message:'Email/password registration disabled' });
	}
	let user = await User.findOne({email,provider:'email',authType:'email'});
	if(user){
		return res.status(402).json({
			success:false,
			message:"User already exists: please log in instead!"
		})
	}
	const salt = bcrypt.genSaltSync(10);
	const hash = bcrypt.hashSync(password, salt);
	const picture = getAvatarUrl(name,"");
	const referredBy = await getReferralOwnerId(referrerId);
	user = await User.create({
		name,
		email,
		profileImage:picture,
		password:hash,
		role:"user",
		authType:"email",
		lastLogIn:Date.now(),
		currentUploadedSize:0,
		maxUploadSize:53687091200, //50 GB
		referredBy,
	})
	const access = signAccessToken({ userId: user._id, role: user.role });
    const refresh = await rotateRefresh(user, 14);
    setRefreshCookie(res, refresh, 14);
	const entitlements = await getEntitlementSnapshotForUser(user);
	sendauthEmail(user,req);
	return res.status(200).json({
		token: access,
		success:true,
		message:"User created successfully",
		user:{
			_id:user._id,
			name:user.name,
			email:user.email,
			role:user.role,
			publicKey:user.publicKey,
			currentUploadedSize:user.currentUploadedSize,
			maxUploadSize:user.maxUploadSize,
			qrCode:user.qrCode,
			entitlements,
			fileSettings:user?.fileSettings,
			privacy:user?.privacy,
			notifications:user?.notifications,
			hasActiveSubscription: user.hasActiveSubscription,
			tokenBalance: user.tokenBalance,
			tokensPurchased: user.tokensPurchased,
			tokensSpent: user.tokensSpent,
		}
	})
}
export const logInUsingGoogle = async(req,res)=>{
	const {token,referrerId} = req.query;
	const settings = await getSettingsFull()
	// Enforce auth settings
	if(settings && settings.authSettings && settings.authSettings.allowedGoogleLogin === false){
		return res.status(403).json({ success:false, message:'Google login disabled' });
	}
	if(!token){
		return res.status(400).json({ success:false, message:'Token required' });
	}
	// const ticket = await oAuthGoogleClient.getTokenInfo(token);
	oAuthGoogleClient.setCredentials({ access_token: token });
	const userInfo = await oauth2.userinfo.get({
		auth: oAuthGoogleClient,
	})
	if(!userInfo){
		return res.status(400).json({ success:false, message:'Failed to fetch user info' });
	}
	const {email,picture,name} = userInfo.data;
	let user = await User.findOne({ email: email,authType:'google',provider:'google' });
	const signupCompleted = !user;
	if(user){
		if(user.profileImage === undefined || user.profileImage === ''){
			user.profileImage = picture || getAvatarUrl(name,"");
		}
		user.lastLogIn = Date.now();
	}else{
		user = new User({
			name: name,
			email: email,
			profileImage:picture || getAvatarUrl(name,""),
			password: '',
			role: "user",
			provider: "google",
			authType:"google",
			description: "",
			lastLogIn: Date.now(),
			referredBy: await getReferralOwnerId(referrerId),
		});
	}
	const updatedUser = await user.save();
	const access = signAccessToken({ userId: updatedUser._id, role: updatedUser.role });
    const refresh = await rotateRefresh(updatedUser, 14);
    setRefreshCookie(res, refresh, 14);
	const entitlements = await getEntitlementSnapshotForUser(updatedUser);
	sendauthEmail(updatedUser, req);
	return res.status(200).json({
		success:true, 
		token: access,
		message:'Google login successful',
        signupCompleted,
		user:{
			_id:updatedUser._id,
			name:updatedUser.name,
			profileImage:updatedUser.profileImage,
			email:updatedUser.email,
			role:updatedUser.role,
			publicKey:updatedUser.publicKey,
			currentUploadedSize:updatedUser.currentUploadedSize,
			maxUploadSize:updatedUser.maxUploadSize,
			qrCode:updatedUser.qrCode,
			entitlements,
			fileSettings:updatedUser?.fileSettings,
			privacy:updatedUser?.privacy,
			notifications:updatedUser?.notifications,
			lastLogIn:updatedUser.lastLogIn,
			hasActiveSubscription: updatedUser.hasActiveSubscription,
			tokenBalance: updatedUser.tokenBalance,
			tokensPurchased: updatedUser.tokensPurchased,
			tokensSpent: updatedUser.tokensSpent,
		}
	});
}

export const authenticateGithub = async (req, res) => {
	const settings = await getSettingsFull()
	if(settings && settings.authSettings && !settings.authSettings.allowGitLogin){
		return res.redirect(`${process.env.CLIENT_URL}/github/callback?error=GitHubLoginDisabled`);
	}
    if (!req.user || !req.user._json?.email) {
        return res.redirect(`${process.env.CLIENT_URL}/github/callback?error=EmailNotFound`);
    }

    let user = await User.findOne({ email: req.user._json.email});
    const signupCompleted = !user;

    if (!user) {
        user = await User.create({
            name: req.user.displayName || req.user.username || "GitHub User",
            email: req.user._json.email,
			profileImage:req?.user?.photos[0]?.value || getAvatarUrl(req.user.displayName || req.user.username || "GitHub User",""),
            password: '',
            role: "user",
            provider: "github",
			authType:req.user.provider || "github",
            description: req.user._json.bio || "",
            lastLogIn: Date.now(),
			referredBy: await getReferralOwnerId(req.cookies?.ob_referral),
        });
    } else {
        user.lastLogIn = Date.now();
        user = await user.save();
    }
	const updatedUser = await user.save();
	const access = signAccessToken({ userId: updatedUser._id, role: updatedUser.role });
    const refresh = await rotateRefresh(updatedUser, 14);
    setRefreshCookie(res, refresh, 14);
	res.clearCookie('ob_referral');
	sendauthEmail(user,req);
    return res.redirect(`${process.env.CLIENT_URL}/github/callback?token=${access}${signupCompleted ? '&signup_completed=1' : ''}`);
};


export const logInUser = async(req,res)=>{
	const settings = await getSettingsFull()
	if(settings && settings.authSettings && settings.authSettings.allowEmailPassword === false){
		return res.status(403).json({ success:false, message:'Email/password login disabled' });
	}
    const {email,password} = req.body
    const user = await User.findOne({email});
    if(!user) return res.status(400).json({ success:false, message:"User not found" });
    const isMatch = await bcrypt.compare(password,user.password || '');
    if(!isMatch) return res.status(400).json({ success:false, message:"Incorrect Password" });
    user.lastLogIn = Date.now();
	if(!user.profileImage){
		user.profileImage = getAvatarUrl(user.name,"");
	}
    const updatedUser = await user.save();

    const access = signAccessToken({ userId: updatedUser._id, role: updatedUser.role });
    const refresh = await rotateRefresh(updatedUser, 14);
    setRefreshCookie(res, refresh, 14);
	const entitlements = await getEntitlementSnapshotForUser(updatedUser);
	sendauthEmail(updatedUser,req);
    return res.status(200).json({
        success:true,
        message:"User logged in successfully",
        token: access,
        user:{
			_id:updatedUser._id,
            name:updatedUser.name,
			profileImage:updatedUser.profileImage,
            email:updatedUser.email,
            role:updatedUser.role,
            lastLogIn:Date.now(),
            publicKey:updatedUser.publicKey,
            currentUploadedSize:updatedUser.currentUploadedSize,
            maxUploadSize:updatedUser.maxUploadSize,
            qrCode:updatedUser.qrCode,
			entitlements,
            fileSettings:updatedUser?.fileSettings,
            privacy:updatedUser?.privacy,
            notifications:updatedUser?.notifications,
			hasActiveSubscription: updatedUser.hasActiveSubscription,
			tokenBalance: updatedUser.tokenBalance,
			tokensPurchased: updatedUser.tokensPurchased,
			tokensSpent: updatedUser.tokensSpent,
        }
    })
}

export const verifyGithubLogin = async(req,res)=>{
	const user = await User.findById(req.user.id).select('-__v');
	if (!user) return res.status(404).json({ message: 'User not found' });
	const entitlements = await getEntitlementSnapshotForUser(user);
	
	res.status(200).json({
		success: true,
		message: 'User fetched successfully',
		user: {
			_id: user._id,
			name: user.name,
			email: user.email,
			profileImage: user.profileImage,
			role: user.role,
			lastLogIn: user.lastLogIn,
			publicKey:user.publicKey,
			currentUploadedSize:user.currentUploadedSize,
			maxUploadSize:user.maxUploadSize,
			qrCode:user.qrCode,
			entitlements,
			fileSettings:user?.fileSettings,
			privacy:user?.privacy,
			notifications:user?.notifications,
			hasActiveSubscription: user.hasActiveSubscription,
			tokenBalance: user.tokenBalance,
			tokensPurchased: user.tokensPurchased,
			tokensSpent: user.tokensSpent,
		},
	});
}
export const gitHubUser = async(req,res)=>{
	const user = await User.findById(req.user.id).select("-password -__v -privateKey");
	if(!user){
		return res.status(400).json({
			success:false,
			message:"User not found"
		})
	}
	const access = signAccessToken({ userId: user._id, role: user.role });
    const refresh = await rotateRefresh(user, 14);
    setRefreshCookie(res, refresh, 14);
	const entitlements = await getEntitlementSnapshotForUser(user);
	return res.status(200).json({
		success:true,
		message:"User fetched successfully",
		token: access,
		user:{
			_id:user._id,
			name:user.name,
			email:user.email,
			profileImage: user.profileImage,
			role:user.role,
			publicKey:user.publicKey,
			currentUploadedSize:user.currentUploadedSize,
			maxUploadSize:user.maxUploadSize,
			qrCode:user.qrCode,
			entitlements,
			fileSettings:user?.fileSettings,
			privacy:user?.privacy,
			notifications:user?.notifications,
			hasActiveSubscription: user.hasActiveSubscription,
			tokenBalance: user.tokenBalance,
			tokensPurchased: user.tokensPurchased,
			tokensSpent: user.tokensSpent,
		}
	})
}
export const getUser = async (req, res) => {
	try {
		const userId = req.user.id;

		const cacheKey = `user:${userId}`;

		// 1️⃣ Check cache first
		const cachedUser = await redis.get(cacheKey);
		if (cachedUser) {
			return res.status(200).json(JSON.parse(cachedUser));
		}

		// 2️⃣ Fetch from DB

		const[
			user,
			recentUploadsCount,
			uploadedFileCount,
			uploadedFolderCount,
			dropZoneFileCount
		] = await Promise.all([
			User.findById(userId).select("-password -__v -privateKey").lean(),
			File.countDocuments({ userId,createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }, dropzoneFile: { $ne: true }, fileType: { $ne: 'folder' } }),
			File.countDocuments({ userId: userId ,fileType: { $ne: 'folder' }, dropzoneFile: { $ne: true } }),
			File.countDocuments({ userId: userId, fileType: { $eq: 'folder' }, dropzoneFile: { $ne: true } }),
			File.countDocuments({ userId: userId, dropzoneFile:{ $eq: true } ,fileType: { $ne: 'folder' } })
		]);		


		if (!user)
			return res.status(400).json({
				success: false,
				message: "User not found"
			});

		const entitlements = await getEntitlementSnapshotForUser(user);

		const response = {
			success: true,
			message: "User fetched successfully",
			user: {
				_id: user._id,
				name: user.name,
				email: user.email,
				profileImage: user.profileImage,
				role: user.role,
				publicKey: user.publicKey,
				currentUploadedSize: user.currentUploadedSize,
				maxUploadSize: user.maxUploadSize,
				qrCode: user.qrCode,
				entitlements,
				fileSettings: user?.fileSettings,
				privacy: user?.privacy,
				notifications: user?.notifications,
				hasActiveSubscription: user.hasActiveSubscription,
				tokenBalance: user.tokenBalance,
				tokensPurchased: user.tokensPurchased,
				tokensSpent: user.tokensSpent,
				uploadedFileCount,
				uploadedFolderCount,
				dropZoneFileCount,
				recentUploadsCount
			}
		};

		// 3️⃣ Cache response
		await redis.set(
			cacheKey,
			JSON.stringify(response),
			"EX",
			30 // Cache for 30 seconds
		);

		res.status(200).json(response);

	} catch (err) {
		logger.error("getUser error:", err);

		res.status(500).json({
			success: false,
			message: "Failed to fetch user"
		});
	}
};

export const getUserTokens = async (req, res) => {
	try {
		const userId = req.user.id;
		const cacheKey = `user:tokens:${userId}`;

		const cached = await redis.get(cacheKey);
		if (cached) {
			return res.status(200).json(JSON.parse(cached));
		}

		const user = await User.findById(userId)
			.select('tokenBalance tokensPurchased tokensSpent hasActiveSubscription role')
			.lean();

		if (!user) {
			return res.status(404).json({
				success: false,
				message: 'User not found',
			});
		}

		const response = {
			success: true,
			message: 'User token summary fetched successfully',
			data: {
				userId,
				tokenBalance: Number(user.tokenBalance || 0),
				tokensPurchased: Number(user.tokensPurchased || 0),
				tokensSpent: Number(user.tokensSpent || 0),
				hasActiveSubscription: Boolean(user.hasActiveSubscription),
				role: user.role,
			},
		};

		await redis.set(cacheKey, JSON.stringify(response), 'EX', 30);
		return res.status(200).json(response);
	} catch (err) {
		logger.error('getUserTokens error:', err);
		return res.status(500).json({
			success: false,
			message: 'Failed to fetch user token summary',
		});
	}
};

export const updateUserSettings = async(req,res)=>{
	const user = await User.findById(req.user.id);
	if (!user) {
		return res.status(404).json({ success: false, message: "User not found" });
	}
	const { fileSettings, notifications, privacy } = req.body;

    if (fileSettings) {
        // Map frontend keys to model keys
		const userFileSetting ={
			defaultExpiry: fileSettings?.defaultExpiry ?? user.fileSettings.defaultExpiry,
			autoEncrypt: fileSettings?.autoEncrypt ?? user.fileSettings.autoEncrypt,
			enableCompression: fileSettings?.compression ?? user.fileSettings.enableCompression,
		}
		user.fileSettings = userFileSetting;

    }

    // Update notifications (replace or merge as needed)
    if (notifications) {
        user.notifications = [
            ...(Object.entries(notifications).map(([type, value]) => ({
                message: `${type} notifications`,
                type,
                seen: !value ? true : false,
            })))
        ];
    }

    // Update privacy fields if present
    if (privacy) {
        // Map frontend keys to model keys
		const userPrivacy = {
			publicProfile: privacy.publicProfile ?? user.privacy.publicProfile,
			allowIndexing: privacy.allowIndexing ?? user.privacy.allowIndexing,
		}
		user.privacy = userPrivacy;
    }

    await user.save();

    return res.status(200).json({
        success: true,
        message: "Settings updated successfully",
        fileSettings: user.fileSettings,
        notifications: user.notifications,
        privacy: user.privacy,
        profileImage: user.profileImage,
    });
};
export const updateUser = async(req,res)=>{
    const user = await User.findById(req.user.id).select("-password -__v -privateKey");

    if (!user) {
        return res.status(404).json({
            success: false,
            message: "User not found",
        });
    }

    const { name, email, description } = req.body;

    if (name) user.name = name;
    if (email) user.email = email;
    if (description) user.description = description;

    const updatedUser = await user.save();
	const access = signAccessToken({ userId: updatedUser._id, role: updatedUser.role });
    const refresh = await rotateRefresh(updatedUser, 14);
    setRefreshCookie(res, refresh, 14);
    return res.status(200).json({
        success: true,
        message: "User updated successfully",
        token:access,
        user: {
            name: updatedUser.name,
			profileImage:updatedUser.profileImage,
            email: updatedUser.email,
            role: updatedUser.role,
            currentUploadedSize: updatedUser.currentUploadedSize,
            maxUploadSize: updatedUser.maxUploadSize,
            description: updatedUser.description,
        }
    });
}
export const updatePassword = async (req, res) => {
	const { currentPassword, newPassword } = req.body;

	const user = await User.findById(req.user.id);
	if (!user) {
		return res.status(404).json({ success: false, message: "User not found" });
	}
	if(user.authType === 'github'){
		return res.status(400).json({ success: false, message: "Github users cannot update password" });
	}

	const isMatch = await bcrypt.compare(currentPassword, user.password || '');
	if (!isMatch) {
		return res.status(400).json({ success: false, message: "Incorrect Password" });
	}

	const salt = bcrypt.genSaltSync(10);
	const hash = bcrypt.hashSync(newPassword, salt);

	user.password = hash;
	const updatedUser = await user.save();
	const access = signAccessToken({ userId: updatedUser._id, role: updatedUser.role });
    const refresh = await rotateRefresh(updatedUser, 14);
    setRefreshCookie(res, refresh, 14);
	return res.status(200).json({
		success: true,
		message: "User password updated successfully",
		user: {
			name: updatedUser.name,
			email: updatedUser.email,
			role: updatedUser.role,
			currentUploadedSize: updatedUser.currentUploadedSize,
			maxUploadSize: updatedUser.maxUploadSize
		},
		token: access
	});
};

export const requestPasswordReset = async (req,res)=>{
	const { email } = req.body;
	if(!email) return res.status(400).json({ success:false, message:'Email required' });
	const user = await User.findOne({ email });
	if(!user) return res.status(200).json({ success:true, message:'If account exists, OTP sent' }); // do not reveal
	const otp = Math.floor(100000 + Math.random()*900000).toString();
	const hash = bcrypt.hashSync(otp, 10);
	user.resetOtpHash = hash;
	user.resetOtpExpires = new Date(Date.now() + 1000 * 60 * 10); // 10 min
	await user.save();
	await sendVerificationEmail(email, otp);
	return res.status(200).json({ success:true, message:'If account exists, OTP sent' });
};

export const verifyPasswordResetOtp = async (req,res)=>{
	const { email, otp } = req.body;
	if(!email || !otp) return res.status(400).json({ success:false, message:'Email & OTP required' });
	const user = await User.findOne({ email });
	if(!user || !user.resetOtpHash || !user.resetOtpExpires) return res.status(400).json({ success:false, message:'Invalid or expired OTP' });
	if(user.resetOtpExpires < Date.now()) return res.status(400).json({ success:false, message:'OTP expired' });
	const ok = await bcrypt.compare(otp, user.resetOtpHash);
	if(!ok) return res.status(400).json({ success:false, message:'Invalid OTP' });
	const resetToken = crypto.randomBytes(24).toString('hex');
	user.resetOtpHash = bcrypt.hashSync(resetToken,10);
	await user.save();
	return res.status(200).json({ success:true, message:'OTP verified', resetToken });
};

export const finalizePasswordReset = async (req,res)=>{
	const { email, resetToken, newPassword } = req.body;
	if(!email || !resetToken || !newPassword) return res.status(400).json({ success:false, message:'Missing fields' });
	const user = await User.findOne({ email });
	if(!user || !user.resetOtpHash || !user.resetOtpExpires) return res.status(400).json({ success:false, message:'Invalid reset session' });
	if(user.resetOtpExpires < Date.now()) return res.status(400).json({ success:false, message:'Reset session expired' });
	const ok = await bcrypt.compare(resetToken, user.resetOtpHash);
	if(!ok) return res.status(400).json({ success:false, message:'Invalid reset token' });
	const salt = bcrypt.genSaltSync(10);
	user.password = bcrypt.hashSync(newPassword, salt);

	user.resetOtpHash = undefined;
	user.resetOtpExpires = undefined;
	await user.save();
	return res.status(200).json({ success:true, message:'Password reset successful' });
};
export const refreshSession = async (req, res) => {
    const token = req.cookies?.refresh_token;
    if (!token) return res.status(401).json({ success:false, message:'Missing refresh token' });

    const userId = req.body?.userId || req.query?.userId || null; // optional hint
    // Find by hashed token
    const hash = hashRefreshToken(token);
    const user = await User.findOne({ refreshTokenHash: hash }).select('_id role refreshTokenExpiresAt');
    if (!user) return res.status(401).json({ success:false, message:'Invalid refresh token' });
    if (!user.refreshTokenExpiresAt || user.refreshTokenExpiresAt < new Date()) {
        return res.status(401).json({ success:false, message:'Refresh token expired' });
    }

    const newRefresh = await rotateRefresh(user, 14);
    setRefreshCookie(res, newRefresh, 14);

    const access = signAccessToken({ userId: user._id, role: user.role });
    return res.status(200).json({ success:true, token: access });
};

export const logout = async (req, res) => {
	const userId = req.user.id;
	const token = req.cookies?.refresh_token;
	if (token) {
		const hash = hashRefreshToken(token);
		await User.updateOne(
			{ refreshTokenHash: hash },
			{ $unset: { refreshTokenHash: 1, refreshTokenExpiresAt: 1 } }
		);
	}
	const cacheKey = `user:${userId}`;
	await redis.del(cacheKey);

	try {
		req.session?.destroy?.(() => {});
		res.clearCookie('refresh_token', { path: '/api/auth/refresh' });
		// refresh for admin
		res.clearCookie('refresh_token', { path: '/api/admin/auth/refresh' });
		res.clearCookie('connect.sid');
	} catch(error) {
		logger.error("Error during logout:", error.message);
		return res.status(500).json({ success: false, message: 'Logout failed' });
	}
	return res.status(200).json({ success: true, message: 'Logged out' });
};


