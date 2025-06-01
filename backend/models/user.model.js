import mongoose from "mongoose";


const userSchema = new mongoose.Schema({
	name: { type: String, required: true },
	email: { type: String, required: true, unique: true },
	password: { type: String, required: true },
	currentUploadedSize: { type: Number, default: 0 },
	maxUploadSize: {
		type: Number,
		default: 53687091200, // 50 GB
	},
	role: { type: String, default: "user",enum:["user","admin"]},
},{timestamps:true});

const User = mongoose.model('User', userSchema);
export default User;