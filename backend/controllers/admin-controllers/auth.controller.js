import bcrypt from "bcryptjs"
import User from "../../models/user.model.js";
import { signAccessToken, generateRefreshToken, hashRefreshToken } from "../../lib/generateJwt.js"
import { generateUserKeyPair } from "../../lib/other.utils.js";

function setRefreshCookie(res, token, days = 14) {
    const maxAgeMs = days * 24 * 60 * 60 * 1000;
    res.cookie('refresh_token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/api/admin/auth/refresh',
        maxAge: maxAgeMs
    });
}

async function rotateRefresh(user, days = 14) {
    const rt = generateRefreshToken();
    user.refreshTokenHash = hashRefreshToken(rt);
    user.refreshTokenExpiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
    await user.save();
    return rt;
}

export const registerUser = async(req,res)=>{
	const {name,email,password} = req.body
	let user = await User.findOne({email})
	if(user){
		return res.status(400).json({
			success:false,
			message:"User already exists"
		})
	}
	const salt = bcrypt.genSaltSync(10);
	const hash = bcrypt.hashSync(password, salt);
	const{publicKey,privateKey} = generateUserKeyPair();
	user = await User.create({
		name,
		email,
		password:hash,
		role:"admin",
		publicKey,
		privateKey,
		lastLogIn:Date.now(),
	})
	const access = signAccessToken({ userId: user._id, role: user.role });
    const refresh = await rotateRefresh(user, 30); // admins 30d
    setRefreshCookie(res, refresh, 30);
	return res.status(200).json({
		success:true,
		message:"User created successfully",
		user:{
			_id:user._id,
			name:user.name,
			email:user.email,
			role:user.role,
			lastLogIn:user.lastLogIn,
		},
		token: access
	})
}

export const logInUser = async(req,res)=>{
	const {email,password} = req.body
	const user = await User.findOne({email})
	// console.log("user",user);
	if(!user || user.role !== "admin") return res.status(400).json({ success:false, message:"User not found" })
	const isMatch = await bcrypt.compare(password,user.password || '');
	if(!isMatch) return res.status(400).json({ success:false, message:"Incorrect Password" })
	const access = signAccessToken({ userId: user._id, role: user.role });
    const refresh = await rotateRefresh(user, 30);
    setRefreshCookie(res, refresh, 30);
	return res.status(200).json({
		success:true,
		message:"User logged in successfully",
		user:{
			_id:user._id,
			name:user.name,
			email:user.email,
			role:user.role,
			lastLogIn:user.lastLogIn
		},
		token: access
	})
}

export const getUser = async(req,res)=>{
	const user = await User.findById(req.user.id).select('_id role name email lastLogIn').lean();
	if(!user || user.role !== "admin") return res.status(400).json({ success:false, message:"User not found" })
	return res.status(200).json({ success:true, message:"User fetched successfully", user })
}

// Optional admin refresh
export const refreshAdminSession = async (req,res)=>{
    const token = req.cookies?.refresh_token;
    if (!token) return res.status(401).json({ success:false, message:'Missing refresh token' });
    const hash = hashRefreshToken(token);
    const user = await User.findOne({ refreshTokenHash: hash, role: 'admin' }).select('_id role refreshTokenExpiresAt');
    if (!user || !user.refreshTokenExpiresAt || user.refreshTokenExpiresAt < new Date()) {
        return res.status(401).json({ success:false, message:'Invalid or expired refresh token' });
    }
    const newRefresh = await rotateRefresh(user, 30);
    setRefreshCookie(res, newRefresh, 30);
    const access = signAccessToken({ userId: user._id, role: user.role });
    return res.status(200).json({ success:true, token: access });
}