// models/File.js
import mongoose from 'mongoose';

const fileSchema = new mongoose.Schema({
    fileId: { type: String, required: true },
	filename: { type: String, required: true },
	sendingEmail:[{type:String}],
	sharedWith:{type:Number,default:0},
	shareUrl:{type:String},
	userId:{type:mongoose.Schema.Types.ObjectId,ref:"User"},
	size:{type:Number},
	filePath:{type:String,required:true},
	fileUrl:{type:String,required:true},
	folderPath:{type:String,default:""},
	note:{type:String,},
	uploadedAt: { type: Date, default: Date.now },
	expiresAt: { type: Date },
	downloadCount: { type: Number, default: 0 },
    shareCount:{type: Number, default: 0 },
	encrypted: { type: Boolean, default: false },
	password: { type: String },
	encryptedKey: { type: String },
	encryptionIv: { type: String },
	iv: { type: String },
	contentHash: { type: String }, // SHA256 hash of file (post-encryption if encrypted)
    unlockTime: { type: Date, default: null},
    isLocked: { type: Boolean, default: false },
	fileType:{type:String,default:"file",enum:["file","folder"]},
},{timestamps:true});
const File = mongoose.model('File', fileSchema);

export default File;
