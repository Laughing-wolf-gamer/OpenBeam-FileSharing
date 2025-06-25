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

	console.log("Received Settings Update:", req.body);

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

	console.log("Updated Settings:", updatedSettings);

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

	console.log("Email Template Update Request:", req.body);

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