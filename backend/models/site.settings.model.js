import mongoose from "mongoose";

const settingsSchema = new mongoose.Schema({
	defaultExpiration: { type: String, default:'60m' },
	maximumUploadSizeRegistered: { type: Number, default: 20 },// gb
	maximumUploadSizeOffline: { type: Number, default: 7 }, // gb
	allowPasswordProtection: { type: Boolean, default: false },
	allowAnonymousUploads: { type: Boolean, default: false },
	notifyOnDownload: { type: Boolean, default: false },
	maxLiveShareFileSize:{type: Number, default: 7},// gb
	maintainanceMode:{
		maintainceTime:{type:Date,default:null},
		isInMaintainance:{type:Boolean,default:false}
	},
	authSettings:{
		allowEmailPassword:{type: Boolean, default: false},
		allowPhoneNumber:{type: Boolean, default: false},
		allowGitLogin:{type: Boolean, default: false},
		allowedGoogleLogin:{type: Boolean, default: false}
	},
	fileExpiresTime:[
		{
			label:{type: String},
			value:{type: String},
			requiredLogin:{type: Boolean},
			requiredPremium:{type: Boolean},
		}
	],
	emailTemplate: {
		downloadNotificationEmail: {
		type: String,
		default: `<div style="font-family: Arial, sans-serif; color: #333; max-width: 600px; margin: auto;">
				<h2 style="color: #4f46e5;">{title}</h2>
				<p>Your file <strong>{filename}</strong> is ready.</p>
				<a href="{link}" 
					style="background: #4f46e5; color: white; padding: 10px 15px; border-radius: 5px; text-decoration: none;">
					Download File
				</a>
				<p style="font-size: 12px; color: #888;">{body}</p>
			</div>`
		},
		authLoginEmailTemplate: {
			type: String,
			default: `<div style="font-family: Arial, sans-serif; color: #333; max-width: 600px; margin: auto;">
				<h2 style="color: #4f46e5;">New Login Detected</h2>
				
				<span style="display: block; margin-bottom: 15px;">Hi {name},</span>
				
				<p style="margin-bottom: 20px;">
					We noticed a new login to your OpenBeam account.
				</p>

				<p style="margin-bottom: 20px;">
					If this was you, you can safely ignore this email. Your account remains secure.
				</p>

				<p style="margin-bottom: 20px;">
					<strong>Login Details:</strong><br/>
					Device: {device}<br/>
					Location: {location}<br/>
					Time: {time}
				</p>

				<p style="margin-bottom: 20px; color: #b91c1c;">
					If this wasn’t you, we strongly recommend resetting your password immediately and reviewing your account activity.
				</p>

				<p style="margin-bottom: 20px;">
					You can secure your account by enabling two-factor authentication (2FA) in your account settings.
				</p>

				<p style="margin-bottom: 20px;">
					Need help? Our support team is here for you anytime.
				</p>

				<p>— OpenBeam Security Team</p>
			</div>`
		},
		shareDownloadLinkEmail: {
		type: String,
		default: `
			<div style="font-family: Verdana, Geneva, Tahoma, sans-serif; background: #f0f4ff; padding: 20px; max-width: 600px; margin: auto; border-radius: 10px;">
				<h1 style="color: #1a3e72;">You've Received a File!</h1>
				<p>Hello,</p>
				<p><strong>{senderName}</strong> has shared a file with you:</p>
				<p style="font-weight: bold; font-size: 18px;">{filename}</p>
				<a href="{link}" 
					style="display: inline-block; background: #1a3e72; color: white; padding: 12px 20px; border-radius: 8px; text-decoration: none; font-weight: bold;">
					Click here to download
				</a>
				<p style="margin-top: 20px; font-size: 12px; color: #555;">{additionalInfo}</p>
			</div>`
		},
		newsLetterEmailTemplate: {
			type: String,
			default: `<div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: auto; padding: 20px; background: #e3f2fd; border-radius: 8px; color: #0d47a1;">
						<h1 style="color: #1976d2;">Hello from OpenBeam!</h1>
						<p>We’re excited to share our latest news and updates with you in this newsletter.</p>
						<h2 style="color: #1976d2;">What’s New?</h2>
						<ul>
							<li>Feature 1: Brief description of the new feature.</li>
							<li>Feature 2: Brief description of another new feature.</li>
							<li>Improvement: Brief description of an improvement we made.</li>
						</ul>
						<p>We hope you enjoy these updates! If you have any feedback or suggestions, feel free to reply to this email.</p>
						<p style="font-size: 12px; color: #555;">Thank you for being a part of the OpenBeam community!</p>
					</div>`
		},

	someoneDownloadingNotificationEmail: {
		type: String,
		default: `<div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: auto; padding: 20px; background: #fff8e1; border-radius: 8px; color: #5d4037;">
				<h2 style="color: #ffa726;">File Download Alert</h2>
				<p>Your file <strong>{filename}</strong> was just downloaded.</p>
				<p>Downloaded by: <strong>{downloaderName}</strong> ({downloaderEmail})</p>
				<p>At: <strong>{downloadTime}</strong></p>
				<p style="font-size: 12px; color: #8d6e63;">If this wasn't you, please check your account security.</p>
			</div>`
		}
	},
	emailSettings: {
		smtpService: { type: String, default: "gmail" },
		smtpHost: { type: String },
		smtpPort: { type: Number },
		smtpUser: { type: String },
		smtpSecure: { type: Boolean, default: true }, // true for 465, false for 587
		smtpPass: { type: String },
		fromEmail: { type: String },
		fromName: { type: String },
	},
	branding:{
		headerTitle:{type:String,default:"OpenBeam"},
		logo: { type: String },
		favicon: { type: String },
		canonicalUrl:{type:String},
		lang:{ type: String, default: "en" },
		timezone:{ type: String, default: "UTC" },
		copyright: { type: String, default: "© 2023 My Site" },
		primaryColor: { type: String, default: "#4f46e5" },
		secondaryColor: { type: String, default: "#f0f4ff" },
		darkPrimaryColor: { type: String, default: "#3b3f5c" },
		darkSecondaryColor: { type: String, default: "#e0e7ff" },
	},
	seo:{
		siteTitle: { type: String, default: "My Site" },
		siteDescription: { type: String, default: "My Site Description" },
		siteKeywords: { type: [String], default: ["keyword1", "keyword2"] },
		metaTitle: { type: String },
		metaDescription: { type: String },
		metaKeywords: { type: [String] },
		metaImage: { type: String },
		structuredData: { type: Object }, // For JSON-LD structured data
		facebook: { type: String },
		twitter: { type: String },
		instagram: { type: String },
		linkedin: { type: String },
		github:{type:String},
		reddit:{type:String,},
		googleAnalyticsId: { type: String },
		metaPixelId: { type: String }, // Facebook Pixel
	}

}, { timestamps: true });

const Settings = mongoose.model('Settings', settingsSchema);
export default Settings;
