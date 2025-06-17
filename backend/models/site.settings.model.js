import mongoose from "mongoose";


const settingsSchema = new mongoose.Schema({
}, {timestamps: true, _id: false });

const Settings = mongoose.model('Settings', settingsSchema);
export default Settings;