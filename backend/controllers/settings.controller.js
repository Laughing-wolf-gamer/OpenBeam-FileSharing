import NewsletterSubscriber from "../models/newsLetter.model.js";
import Settings from "../models/site.settings.model.js";

// Helper to get or create singleton settings
async function getOrCreateSettings() {
    let settings = await Settings.findOne();
    if (!settings) {
        settings = await Settings.create({});
    }
    return settings;
}

export const updateStaticSettings = async(req,res)=>{
    const updates = (({
        defaultExpiration,
        maximumUploadSizeRegistered,
        maximumUploadSizeOffline,
        maxLiveShareFileSize,
        allowPasswordProtection,
        notifyOnDownload,
        fileExpiresTime
    }) => ({
        defaultExpiration,
        maximumUploadSizeRegistered,
        maximumUploadSizeOffline,
        maxLiveShareFileSize,
        allowPasswordProtection,
        notifyOnDownload,
        fileExpiresTime
    }))(req.body);

    let settings = await getOrCreateSettings();
    Object.entries(updates).forEach(([k,v])=>{ if(v !== undefined) settings[k] = v; });
    const updatedSettings = await settings.save();
    res.status(200).json({ success: true, message: "Settings updated successfully", settings: updatedSettings });
}

export const updateEmailTemplates = async(req,res)=>{
    const updates = (({
        downloadNotificationEmail,
        shareDownloadLinkEmail,
        someoneDownloadingNotificationEmail
    }) => ({
        downloadNotificationEmail,
        shareDownloadLinkEmail,
        someoneDownloadingNotificationEmail
    }))(req.body);

    let settings = await getOrCreateSettings();
    settings.emailTemplate = settings.emailTemplate || {};
    Object.entries(updates).forEach(([k,v])=>{ if(v !== undefined) settings.emailTemplate[k] = v; });
    const updatedSettings = await settings.save();
    res.status(200).json({ success: true, message: "Email templates updated successfully", settings: updatedSettings });
}

export const getFullSettings = async(req,res)=>{
    const settings = await Settings.findOne({}).select("-__v -_id");
    res.status(200).json({success:true,message:"Settings fetched successfully",settings});
}

export const updateEmailSettings = async(req,res)=>{
    const updates = (({
        smtpService,
        smtpHost,
        smtpPort,
        smtpUser,
        smtpSecure,
        smtpPass,
        fromEmail,
        fromName
    }) => ({
        smtpService,
        smtpHost,
        smtpPort,
        smtpUser,
        smtpSecure,
        smtpPass,
        fromEmail,
        fromName
    }))(req.body);

    let settings = await getOrCreateSettings();
    settings.emailSettings = settings.emailSettings || {};
    Object.entries(updates).forEach(([k,v])=>{ if(v !== undefined) settings.emailSettings[k] = v; });
    const updatedSettings = await settings.save();
    res.status(200).json({ success:true, message:'Email settings updated successfully', settings: updatedSettings });
}

export const updateBrandingSettings = async (req,res)=>{
    const updates = (({
        headerTitle, logo, favicon, lang, timezone, copyright, primaryColor, secondaryColor, darkPrimaryColor, darkSecondaryColor
    }) => ({
        headerTitle, logo, favicon, lang, timezone, copyright, primaryColor, secondaryColor, darkPrimaryColor, darkSecondaryColor
    }))(req.body);
    let settings = await getOrCreateSettings();
    settings.branding = settings.branding || {};
    Object.entries(updates).forEach(([k,v])=>{ if(v !== undefined) settings.branding[k] = v; });
    const updatedSettings = await settings.save();
    res.status(200).json({ success:true, message:'Branding settings updated successfully', settings: updatedSettings });
}

export const updateSeoSettings = async (req,res)=>{
    const { siteTitle, siteDescription, siteKeywords, facebook, twitter, instagram, linkedin, github, reddit } = req.body;
    let settings = await getOrCreateSettings();
    settings.seo = settings.seo || {};
    const parsedKeywords = Array.isArray(siteKeywords)
        ? siteKeywords
        : (typeof siteKeywords === 'string'
            ? siteKeywords.split(',').map(k=>k.trim()).filter(Boolean)
            : undefined);
    const updates = { siteTitle, siteDescription, facebook, twitter, instagram, linkedin, github, reddit };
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
    await NewsletterSubscriber.create({ email });
    res.status(200).json({ success:true, message:`Subscribed ${email} to newsletter successfully` });
};

export const updateAuthSettings = async (req,res)=>{
    const updates = (({
        allowEmailPassword, allowPhoneNumber, allowGitLogin, allowedGoogleLogin
    }) => ({
        allowEmailPassword, allowPhoneNumber, allowGitLogin, allowedGoogleLogin
    }))(req.body);
    let settings = await getOrCreateSettings();
    settings.authSettings = settings.authSettings || {};
    Object.entries(updates).forEach(([k,v])=>{ if(v !== undefined) settings.authSettings[k] = v; });
    const updatedSettings = await settings.save();
    res.status(200).json({ success:true, message:'Auth settings updated successfully', settings: updatedSettings });
}