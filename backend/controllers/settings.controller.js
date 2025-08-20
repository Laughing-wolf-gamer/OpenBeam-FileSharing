import NewsletterSubscriber from "../models/newsLetter.model.js";
import Settings from "../models/site.settings.model.js";


export const updateStaticSettings = async(req,res)=>{
	const {
		defaultExpiration,
		maximumUploadSizeRegistered,
        maximumUploadSizeOffline,
		maxLiveShareFileSize,
		allowPasswordProtection,
		notifyOnDownload,
		fileExpiresTime
	} = req.body;


	// Find existing settings document (assuming singleton settings)
	let settings = await Settings.findOne();

	// If not found, create a new document
	if (!settings) {
		settings = new Settings({});
	}

	// Update only provided fields
	if (defaultExpiration !== undefined) settings.defaultExpiration = defaultExpiration;
	if (maximumUploadSizeRegistered !== undefined) settings.maximumUploadSizeRegistered = maximumUploadSizeRegistered;
	if (maximumUploadSizeOffline !== undefined) settings.maximumUploadSizeOffline = maximumUploadSizeOffline;
	if (maxLiveShareFileSize !== undefined) settings.maxLiveShareFileSize = maxLiveShareFileSize;
	if (allowPasswordProtection !== undefined) settings.allowPasswordProtection = allowPasswordProtection;
	if (notifyOnDownload !== undefined) settings.notifyOnDownload = notifyOnDownload;
	if (fileExpiresTime !== undefined) settings.fileExpiresTime = fileExpiresTime;

	// Save changes
	const updatedSettings = await settings.save();


	res.status(200).json({
		success: true,
		message: "Settings updated successfully",
		settings: updatedSettings
	});
}


export const updateEmailTemplates = async(req,res)=>{
	const {
		downloadNotificationEmail,
		shareDownloadLinkEmail,
		someoneDownloadingNotificationEmail
	} = req.body;


	// Find the singleton settings document
	let settings = await Settings.findOne();

	// Create new if not exists
	if (!settings) {
		settings = new Settings({});
	}

	// Ensure emailTemplate object exists
	if (!settings.emailTemplate || typeof settings.emailTemplate !== 'object') {
		settings.emailTemplate = {};
	}

	// Update only provided templates
	if (downloadNotificationEmail !== undefined) {
		settings.emailTemplate.downloadNotificationEmail = downloadNotificationEmail;
	}
	if (shareDownloadLinkEmail !== undefined) {
		settings.emailTemplate.shareDownloadLinkEmail = shareDownloadLinkEmail;
	}
	if (someoneDownloadingNotificationEmail !== undefined) {
		settings.emailTemplate.someoneDownloadingNotificationEmail = someoneDownloadingNotificationEmail;
	}

	const updatedSettings = await settings.save();

	res.status(200).json({
		success: true,
		message: "Email templates updated successfully",
		settings: updatedSettings
	});
}

export const getFullSettings = async(req,res)=>{
	const settings = await Settings.findOne({}).select("-__v -_id");
	res.status(200).json({success:true,message:"Settings fetched successfully",settings});
}

export const updateEmailSettings = async(req,res)=>{
	const {
		smtpService,
		smtpHost,
		smtpPort,
		smtpUser,
		smtpSecure,
		smtpPass,
		fromEmail,
		fromName,
	} = req.body;

	let settings = await Settings.findOne();
	if(!settings){
		settings = new Settings({});
	}

	if(!settings.emailSettings || typeof settings.emailSettings !== 'object'){
		settings.emailSettings = {};
	}

	// Only assign provided fields
	const updates = { smtpService, smtpHost, smtpPort, smtpUser, smtpSecure, smtpPass, fromEmail, fromName };
	Object.entries(updates).forEach(([k,v])=>{
		if(v !== undefined) settings.emailSettings[k] = v;
	});

	const updatedSettings = await settings.save();
	res.status(200).json({
		success:true,
		message:'Email settings updated successfully',
		settings: updatedSettings
	})
}

// Update Branding Settings
export const updateBrandingSettings = async (req,res)=>{
	const {headerTitle, logo, favicon, lang, timezone, copyright, primaryColor, secondaryColor,darkPrimaryColor,darkSecondaryColor } = req.body;
	let settings = await Settings.findOne();
	if(!settings){
		settings = new Settings({});
	}
	if(!settings.branding || typeof settings.branding !== 'object'){
		settings.branding = {};
	}
	const updates = { headerTitle, logo, favicon, lang, timezone, copyright, primaryColor, secondaryColor,darkPrimaryColor,darkSecondaryColor };
	Object.entries(updates).forEach(([k,v])=>{ if(v !== undefined) settings.branding[k] = v; });
	const updatedSettings = await settings.save();
	res.status(200).json({ success:true, message:'Branding settings updated successfully', settings: updatedSettings });
}

// Update SEO Settings
export const updateSeoSettings = async (req,res)=>{
	const { siteTitle, siteDescription, siteKeywords, facebook, twitter, instagram, linkedin, github,reddit } = req.body;
	console.log(req.body);
	let settings = await Settings.findOne();
	if(!settings){
		settings = new Settings({});
	}
	if(!settings.seo || typeof settings.seo !== 'object'){
		settings.seo = {};
	}
	const parsedKeywords = Array.isArray(siteKeywords)
		? siteKeywords
		: (typeof siteKeywords === 'string'
			? siteKeywords.split(',').map(k=>k.trim()).filter(Boolean)
			: undefined);
	const updates = { siteTitle, siteDescription, facebook, twitter, instagram, linkedin, github,reddit };
	Object.entries(updates).forEach(([k,v])=>{ if(v !== undefined) settings.seo[k] = v; });
	if(parsedKeywords !== undefined) settings.seo.siteKeywords = parsedKeywords;
	const updatedSettings = await settings.save();
	res.status(200).json({ success:true, message:'SEO settings updated successfully', settings: updatedSettings });
}
export const subscribeUserToNewsletter = async (req,res)=>{
	const { email } = req.body;
	if(!email){
		return res.status(400).json({ success:false, message:'Email is required' });
	}
	const existingSubscriber = await NewsletterSubscriber.findOne({ email });
	if(existingSubscriber){
		return res.status(400).json({ success:false, message:'Email is already subscribed' });
	}
	const newSubscriber = new NewsletterSubscriber({ email });
	await newSubscriber.save();
	res.status(200).json({ success:true, message:`Subscribed ${email} to newsletter successfully` });
};

// Update Auth Settings (enable/disable auth methods)
export const updateAuthSettings = async (req,res)=>{
	const { allowEmailPassword, allowPhoneNumber, allowGitLogin, allowedGoogleLogin } = req.body;
	let settings = await Settings.findOne();
	if(!settings){
		settings = new Settings({});
	}
	if(!settings.authSettings || typeof settings.authSettings !== 'object'){
		settings.authSettings = {};
	}
	const updates = { allowEmailPassword, allowPhoneNumber, allowGitLogin, allowedGoogleLogin };
	Object.entries(updates).forEach(([k,v])=>{ if(v !== undefined) settings.authSettings[k] = v; });
	const updatedSettings = await settings.save();
	res.status(200).json({ success:true, message:'Auth settings updated successfully', settings: updatedSettings });
};