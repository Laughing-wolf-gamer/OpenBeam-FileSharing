import NewsletterSubscriber from "../models/newsLetter.model.js";
import Settings from "../models/site.settings.model.js";
import CryptoJS from 'crypto-js';
import redis, { cacheWithRedis } from "../lib/connectRed.js";
import { generateStructuredData } from "../lib/other.utils.js";
import logger from "../lib/winston.utils.js";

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
    // Use Redis cache for settings
    const settings = await cacheWithRedis(
        'full_settings',
        async () => await Settings.findOne({}).select("-__v -_id"),
        60 // cache for 60 seconds
    );
    res.status(200).json({success:true,settings});
}

export const updateEmailSettings = async (req, res) => {
    const {
        smtpService,
        smtpHost,
        smtpPort,
        smtpUser,
        smtpSecure,
        smtpPass,
        fromEmail,
        fromName
    } = req.body;

    let settings = await getOrCreateSettings();
    if (!settings) {
        return res.status(500).json({ success: false, message: 'Failed to retrieve settings' });
    }

    settings.emailSettings = settings.emailSettings || {};

    if (smtpPass) {
        settings.emailSettings.smtpPass = smtpPass;
    }

    // Update other fields
    if (smtpService !== undefined) settings.emailSettings.smtpService = smtpService;
    if (smtpHost !== undefined) settings.emailSettings.smtpHost = smtpHost;
    if (smtpPort !== undefined) settings.emailSettings.smtpPort = smtpPort;
    if (smtpUser !== undefined) settings.emailSettings.smtpUser = smtpUser;
    if (smtpSecure !== undefined) settings.emailSettings.smtpSecure = smtpSecure;
    if (fromEmail !== undefined) settings.emailSettings.fromEmail = fromEmail;
    if (fromName !== undefined) settings.emailSettings.fromName = fromName;

    const updatedSettings = await settings.save();
    res.status(200).json({ success: true, message: 'Email settings updated successfully', settings: updatedSettings });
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

/* export const updateSeoSettings = async (req,res)=>{
    const {
		siteTitle,
		siteDescription,
		siteKeywords,
		facebook, 
		twitter, 
		instagram, 
		linkedin, 
		github, 
		reddit,
		metaTitle,
		metaDescription,
		metaKeywords,
		metaImage,
		structuredData,
	} = req.body;
    let settings = await getOrCreateSettings();
    settings.seo = settings.seo || {};
    const parsedKeywords = Array.isArray(siteKeywords)
        ? siteKeywords
        : (typeof siteKeywords === 'string'
            ? siteKeywords.split(',').map(k=>k.trim()).filter(Boolean)
            : undefined);
    const updates = { 
		siteTitle,
		siteDescription,
		facebook,
		twitter,
		instagram,
		linkedin,
		github,
		reddit,
		metaTitle, metaDescription, metaKeywords, metaImage, structuredData };
    Object.entries(updates).forEach(([k,v])=>{ if(v !== undefined) settings.seo[k] = v; });
    if(parsedKeywords !== undefined) settings.seo.siteKeywords = parsedKeywords;
    const updatedSettings = await settings.save();
    res.status(200).json({ success:true, message:'SEO settings updated successfully', settings: updatedSettings });
} */
export const updateSeoSettings = async (req, res) => {
    try {

        let settings =
            await getOrCreateSettings();

        settings.seo =
            settings.seo || {};

        const {
            siteTitle,
            siteDescription,
            siteKeywords,

            facebook,
            twitter,
            instagram,
            linkedin,
            github,
            reddit,

            metaTitle,
            metaDescription,
            metaKeywords,
            metaImage
        } = req.body;
        const parseKeywords = (
            keywords
        ) => {

            if (
                Array.isArray(
                    keywords
                )
            )
                return keywords;

            if (
                typeof keywords ===
                "string"
            )
                return keywords
                    .split(",")
                    .map(k =>
                        k.trim()
                    )
                    .filter(Boolean);

            return undefined;
        };
        const updates = {

            siteTitle,
            siteDescription,

            facebook,
            twitter,
            instagram,
            linkedin,
            github,
            reddit,

            metaTitle,
            metaDescription,
            metaImage
        };

        Object.entries(
            updates
        ).forEach(([k, v]) => {

            if (
                v !== undefined
            )
                settings.seo[k] =
                    v;

        });
        const parsedSiteKeywords =
            parseKeywords(
                siteKeywords
            );

        if (
            parsedSiteKeywords
        )
            settings.seo.siteKeywords =
                parsedSiteKeywords;

        const parsedMetaKeywords =
            parseKeywords(
                metaKeywords
            );

        if (
            parsedMetaKeywords
        )
		settings.seo.metaKeywords = parsedMetaKeywords;
        settings.seo.structuredData =generateStructuredData(settings.seo);

        const updatedSettings = await settings.save();
        if (redis)
            await redis.del(
                "full_settings"
            );

        res.status(200).json({

            success: true,

            message:
                "SEO settings updated successfully",

            settings:
                updatedSettings

        });

    } catch (error) {

        console.error(error);

        res.status(500).json({

            success: false,

            message:
                "Failed to update SEO settings"

        });

    }
};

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

export const updateMaintenanceMode = async (req, res) => {
    const { isInMaintainance, maintainceTime } = req.body;
    let settings = await getOrCreateSettings();
    settings.maintainanceMode = settings.maintainanceMode || {};
    if (typeof isInMaintainance === 'boolean') settings.maintainanceMode.isInMaintainance = isInMaintainance;
    settings.maintainanceMode.maintainceTime = maintainceTime || null; // Save as string
    const updatedSettings = await settings.save();
    res.status(200).json({ success: true, message: "Maintenance mode updated", settings: updatedSettings });
};