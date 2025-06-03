import mongoose from "mongoose";


const settingsSchema = new mongoose.Schema({
	name: { type: String, required: true },
	value: { type: String, required: true },
}, {timestamps: true, _id: false });

const Settings = mongoose.model('Settings', settingsSchema);
export default Settings;