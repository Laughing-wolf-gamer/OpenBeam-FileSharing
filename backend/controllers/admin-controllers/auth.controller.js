import bcrypt from "bcryptjs"
import User from "../../models/user.model.js";
import { generateToken } from "../../lib/generateJwt.js";
import { generateUserKeyPair } from "../../lib/other.utils.js";

export const registerUser = async(req,res)=>{
	const {name,email,password} = req.body
	// console.log("User Details: ",req.body);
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
	const token = generateToken(user);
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
		token
	})
}

export const logInUser = async(req,res)=>{
	const {email,password} = req.body
	const user = await User.findOne({email})
	if(user.role !== "admin"){
		return res.status(400).json({
			success:false,
			message:"User not found"
		})
	}
	if(!user){
		return res.status(400).json({
			success:false,
			message:"User not found"
		})
	}
	const isMatch = await bcrypt.compare(password,user.password || '');
	if(!isMatch){
		return res.status(400).json({
			success:false,
			message:"Incorrect Password"
		})
	}
	const token = generateToken(user);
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
		token
	})
}

export const getUser = async(req,res)=>{
	const user = await User.findById(req.user.id).select("-password -__v");
	if(user.role !== "admin"){
		return res.status(400).json({
			success:false,
			message:"User not found"
		})
	}
	return res.status(200).json({
		success:true,
		message:"User fetched successfully",
		user:{
			_id:user._id,
			name:user.name,
			email:user.email,
			role:user.role,
			lastLogIn:user.lastLogIn,
		}
	})
}

export const updateUser = async(req,res)=>{
	// console.log("User Details: ",req.body);
	const user = await User.findByIdAndUpdate(req.user.id,req.body,{new:true}).select("-password -__v");
	const token = generateToken(user);
	res.status(200).json({
		success:true,
		message:"User updated successfully",
		user,
		token
	})
}
export const updatePassword = async(req,res)=> {
	const{currentPassword,newPassword} = req.body
	console.log("Password Details: ",req.body);
	const user = await User.findById(req.user.id);
	const isMatch = bcrypt.compare(currentPassword,user.password || '');
	if(!isMatch){
		return res.status(400).json({
			success:false,
			message:"Incorrect Password"
		})
	}
	const salt = bcrypt.genSaltSync(10);
	const hash = bcrypt.hashSync(newPassword, salt);
	const updatedUser = await User.findByIdAndUpdate(req.user.id,{password:hash},{new:true}).select("-password -__v");
	const token = generateToken(updatedUser);
	res.status(200).json({
		success:true,
		message:"User password updated successfully",
		user:updatedUser,
		token
	})
}