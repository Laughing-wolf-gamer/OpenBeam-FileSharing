import mongoose from "mongoose";


const notificationSchema = new mongoose.Schema({
	message: { type: String, required: true },
	type: { type: String, required: true },
	seen: { type: Boolean, default: false },
}, {timestamps: true, _id: false });

const privacySchema = new mongoose.Schema({
	publicProfile: { type: Boolean, default: true },
	allowIndexing: { type: Boolean, default: true },
	showActivity: { type: Boolean, default: false },
}, { _id: false });

const fileSettingsSchema = new mongoose.Schema({
	defaultExpiry: { type: String, default: "60" },
	autoEncrypt: { type: Boolean, default: false },
	enableCompression: { type: Boolean, default: false },
}, { _id: false });

const userSchema = new mongoose.Schema({
	creditedPaymentReferences: { type: [String], default: [], select: false },
	name: { type: String, required: true,sparse: true },
	email: { type: String, required: true, unique: true, lowercase: true, trim: true },
	freeTokenGrantPending: { type: Boolean, default: false },
	emailVerifiedAt: { type: Date, default: null },
	freeTokensActivatedAt: { type: Date, default: null },
	emailVerificationHash: { type: String, select: false },
	emailVerificationExpires: { type: Date, select: false },
	githubId: { type: String, unique: true, sparse: true },
	password: { type: String },
    location: { type: String },
    profileImage: { type: String },
    description: { type: String },
	currentUploadedSize: { type: Number, default: 0 },
	maxUploadSize: {
		type: Number,
		default: 53687091200, // 50 GB
	},
	role: {
		type: String,
		default: "user",
		enum: ["user", "admin","superadmin"],
	},
	refreshTokenHash: { type: String, default: null, index: true, select: false },
    refreshTokenExpiresAt: { type: Date, default: null, select: false },
	notifications: [notificationSchema],
	privacy: privacySchema,
	fileSettings: fileSettingsSchema,
	blocked:{type:Boolean,default:false},
	lastLogIn:{type:Date},
	resetOtpHash:{ type:String },
	resetOtpExpires:{ type:Date },
	totalFileShares:{type:Number,default:0},
	totalUploads:{type:Number,default:0},
	authType:{type:String,enum:["email","google","github"]},
	provider:{type:String,enum:['github','google','email'],default:'email'},
    subscription: {type: mongoose.Schema.Types.ObjectId, ref:"Subscription"},
	isBanned:{type:Boolean,default:false},
	qrCode:{type:String},
	
	priceId: { type: String, unique: true, sparse: true },
	stripeCustomerId: { type: String, unique: true, sparse: true },
	hasActiveSubscription: { type: Boolean, default: false },
	subscriptionBillingPeriod: { type: String, enum: ['monthly', 'yearly', null], default: null },

	// Token (credits) system for pay-per-use premium features
	tokenBalance: { type: Number, default: 0 },
	tokensPurchased: { type: Number, default: 0 },
	tokensSpent: { type: Number, default: 0 },
	referredBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true },
	referralRewardedAt: { type: Date, default: null },
	referralRewardedUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
}, { timestamps: true });

const User = mongoose.model('User', userSchema);
export default User;
