// models/Folder.model.js

import mongoose from 'mongoose';

const FolderSchema = new mongoose.Schema({
	folderId: { type: String, required: true}, // same as folder name on disk
	// Associated user
	userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },

	// Friendly folder name or label
	name: { type: String },

	// Storage details
	totalSize: { type: Number, default: 0 },     // bytes
	totalFiles: { type: Number, default: 0 },
	totalFolders: { type: Number, default: 0 },  // nested folder count

	// Security & Access
	encrypted: { type: Boolean, default: false },
	password: { type: String, default: '' },      // bcrypt hashed
	isLocked: { type: Boolean, default: false },
	unlockTime: { type: Date, default: null },

	// Sharing
	shareUrl: { type: String },                   // e.g. https://yourapp.com/d/:folderId
	shareWith: { type: Number, default: 0 },   // emails of people it's shared with
	note: { type: String, default: '' },

	filePath:{type:String,required:true},
	fileUrl:{type:String,required:true},

	// Expiry & timing
	expiresAt: { type: Date },
	downloadCount: { type: Number, default: 0 },

	// Notifications
	sendingEmail: { type: [String], default: [] },
}, {timestamps: true});

const Folder = mongoose.model('Folder', FolderSchema);

export default Folder;
