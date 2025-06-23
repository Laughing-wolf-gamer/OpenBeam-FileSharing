import { generateToken } from "../lib/generateJwt.js"
import { generateUserKeyPair } from "../lib/other.utils.js"
import User from "../models/user.model.js"
import bcrypt from "bcryptjs"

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
		role:"user",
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
			publicKey:user.publicKey,
		},
		token
	})
}

export const authenticateGithub = async (req, res) => {
    console.log("Github Authenticated", req.user);

    if (!req.user) {
        return res.redirect(`${process.env.CLIENT_URL}/login?error=UserNotFound`);
    }

    let user = await User.findOne({ email: req.user._json.email });

    if (!user) {
        const { publicKey, privateKey } = generateUserKeyPair();
        user = await User.create({
            name: req.user.displayName,
            email: req.user._json.email,
            password: '',
            role: "user",
            provider: "github",
            publicKey,
            privateKey,
            description: req.user._json.description,
            lastLogIn: Date.now(),
        });
    }

    const token = generateToken(user);

    // Redirect user to frontend with token in URL
    return res.redirect(`${process.env.CLIENT_URL}/github/callback?token=${token}`);
};

export const logInUser = async(req,res)=>{
	const {email,password} = req.body
	const user = await User.findOne({email})
	console.log("User Details: ",req.body);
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
	user.lastLogIn = Date.now();
	await user.save();
	const token = generateToken(user);
	return res.status(200).json({
		success:true,
		message:"User logged in successfully",
		user:{
			name:user.name,
			email:user.email,
			role:user.role,
			lastLogIn:Date.now(),
		},
		token
	})
}

export const getUser = async(req,res)=>{
	const user = await User.findById(req.user.id).select("-password -__v -privateKey");
	if(!user){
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
			publicKey:user.publicKey,
			currentUploadedSize:user.currentUploadedSize,
			maxUploadSize:user.maxUploadSize
		}
	})
}

export const getGithubUser = async (req, res) => {
	console.log("req.user",req.user);
	const user = req.user;
	const foundUser = await User.findOne({email:user._json.email, provider:"github"}).select("-password -__v -privateKey");
	res.json({success:true, message: 'You are logged in', user: foundUser });
}

export const updateUser = async(req,res)=>{
	console.log("User Details: ", req.body);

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

    const token = generateToken(updatedUser);

    res.status(200).json({
        success: true,
        message: "User updated successfully",
        user: {
            name: updatedUser.name,
            email: updatedUser.email,
            role: updatedUser.role,
            currentUploadedSize: updatedUser.currentUploadedSize,
            maxUploadSize: updatedUser.maxUploadSize,
            description: updatedUser.description,
        },
        token,
    });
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
	const updatedUser = await User.findByIdAndUpdate(req.user.id,{password:hash},{new:true}).select("-password -__v -publicKey -privateKey");
	const token = generateToken(updatedUser);
	res.status(200).json({
		success:true,
		message:"User password updated successfully",
		user:{
			name:updatedUser.name,
			email:updatedUser.email,
			role:updatedUser.role,
			currentUploadedSize:user.currentUploadedSize,
			maxUploadSize:user.maxUploadSize
		},
		token
	})
}