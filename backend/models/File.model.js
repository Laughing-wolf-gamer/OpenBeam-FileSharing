// models/File.js
import mongoose from 'mongoose';

const fileSchema = new mongoose.Schema({
    fileId: { type: String, required: true },
	uploadedBy:{type:String},
	filename: { type: String, required: true },
	sendingEmail:[{type:String}],
	sharedWith:{type:Number,default:0},
	shareUrl:{type:String},
	uniqueId:{type:String,default:null},
	userId:{type:mongoose.Schema.Types.ObjectId,ref:"User"},
	dropZoneProxyUserId:{type:mongoose.Schema.Types.ObjectId,ref:"User"},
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
	requiredAccess:{type:Boolean,default:false},
	accessOtp:{type:String,default:null},
	/* Smart Expiry Fields */
	deleteAfterDownload:{ type:Boolean, default:false },
	inactivityDays:{ type:Number, default:null }, // delete if no access within N days
	lastAccessAt:{ type:Date, default: Date.now },
	autoExtend:{ type:Boolean, default:false },
	autoExtendThreshold:{ type:Number, default:5 }, // min downloads+shares during window
	autoExtendBy:{ type:String, default:'1d' }, // parsed by getExpiresTime-like util (later)
	autoExtendedCount:{ type:Number, default:0 }, // prevent infinite
	/* Ephemeral Sharing Fields */
	deleteAfterFirstView:{ type:Boolean, default:false },
	maxAccesses:{ type:Number, default:null }, // total (downloads + shares) threshold
	/* Branding */
	brandingPreset: { type: mongoose.Schema.Types.ObjectId, ref: 'BrandingPreset' }
},{timestamps:true});
const File = mongoose.model('File', fileSchema);

export default File;
