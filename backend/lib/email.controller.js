import nodemailer from 'nodemailer';
import { promisify } from 'util';
import logger from './winston.utils.js';
import Settings from '../models/site.settings.model.js';

let cachedTransportSignature = null;
let cachedTransporter = null;

const buildSignature = (cfg) => [
    cfg.smtpService,
    cfg.smtpHost,
    cfg.smtpPort,
    cfg.smtpUser,
    cfg.smtpSecure,
    cfg.fromEmail,
    cfg.fromName
].join('|');

const createTransporterFromConfig = (cfg) => {
    try {
        const { smtpService, smtpHost, smtpPort, smtpUser, smtpSecure, smtpPass } = cfg;
        const base = {};
        if (smtpService && smtpService !== 'custom' && !smtpHost) {
            base.service = smtpService;
        } else if (smtpHost) {
            base.host = smtpHost;
            if (smtpPort) base.port = smtpPort;
            if (typeof smtpSecure === 'boolean') base.secure = smtpSecure; // secure true => 8000
        }
        base.auth = {
            user: smtpUser || process.env.ADMIN_EMAIL,
			pass: smtpPass || process.env.ADMIN_PASSWORD
        };
        if (base.port === undefined) {
            base.port = base.secure ? 8000 : 587;
        }
        if (base.secure === undefined) {
            base.secure = base.port === 8000; // assume
        }
        return nodemailer.createTransport(base);
    } catch (err) {
        logger.error('Failed to create transporter from config: ' + err.message);
        return nodemailer.createTransport({
            service: 'gmail',
            auth: { user: process.env.ADMIN_EMAIL, pass: process.env.ADMIN_PASSWORD }
        });
    }
};

const getActiveEmailConfig = async () => {
    /* const settings = await Settings.findOne({}).lean();
    const emailSettings = settings?.emailSettings || {};
    return {
        smtpService: emailSettings.smtpService || 'gmail',
		smtpHost: emailSettings.smtpHost || '',
        smtpPort: emailSettings.smtpPort || 8000,
        smtpUser: emailSettings.smtpUser || process.env.ADMIN_EMAIL,
        smtpSecure: typeof emailSettings.smtpSecure === 'boolean' ? emailSettings.smtpSecure : true,
        smtpPass: emailSettings.smtpPass || process.env.ADMIN_PASSWORD,
        fromEmail: emailSettings.fromEmail || process.env.ADMIN_EMAIL,
        fromName: emailSettings.fromName || process.env.FROM_NAME || 'FileShare'
    }; */
	const settings = await Settings.findOne({}).lean();
    const emailSettings = settings?.emailSettings || {};
    let smtpPass = emailSettings.smtpPass || process.env.ADMIN_PASSWORD;

    // Decrypt smtpPass if present and not default
    if (smtpPass && smtpPass !== process.env.ADMIN_PASSWORD) {
        try {
            const bytes = CryptoJS.AES.decrypt(smtpPass, process.env.EMAIL_PASSWORD_KEY);
            smtpPass = bytes.toString(CryptoJS.enc.Utf8);
        } catch (e) {
            smtpPass = process.env.ADMIN_PASSWORD;
        }
    }

    return {
        smtpService: emailSettings.smtpService || 'gmail',
        smtpHost: emailSettings.smtpHost || '',
        smtpPort: emailSettings.smtpPort || 8000,
        smtpUser: emailSettings.smtpUser || process.env.ADMIN_EMAIL,
        smtpSecure: typeof emailSettings.smtpSecure === 'boolean' ? emailSettings.smtpSecure : true,
        smtpPass: smtpPass,
        fromEmail: emailSettings.fromEmail || process.env.ADMIN_EMAIL,
        fromName: emailSettings.fromName || process.env.FROM_NAME || 'FileShare'
    };
};

const getTransporter = async () => {
    const cfg = await getActiveEmailConfig();
    const sig = buildSignature(cfg);
    if (!cachedTransporter || sig !== cachedTransportSignature) {
        cachedTransporter = createTransporterFromConfig(cfg);
        cachedTransportSignature = sig;
    }
    return { transporter: cachedTransporter, cfg };
};

// Generic function to send an email using dynamic settings
export const sendEmail = async (to, subject, text, html = '', options = {}) => {
    try {
        const { transporter, cfg } = await getTransporter();
        const sendMailAsync = promisify(transporter.sendMail.bind(transporter));
        const from = cfg.fromName ? `${cfg.fromName} <${cfg.fromEmail}>` : cfg.fromEmail;
        const mailOptions = { from, to, subject, text, html };
        if (options.cc) mailOptions.cc = options.cc;
        if (options.bcc) mailOptions.bcc = options.bcc;
        const response = await sendMailAsync(mailOptions);
        logger.info('Email sent. MessageId=' + response?.messageId);
        return true;
    } catch (error) {
        logger.error('Error sending email: ' + error.message);
        return false;
    }
};

export const sendVerificationEmail = async (email, otp) => {
    const subject = 'Email OTP Verification';
    const text = `Your OTP is: ${otp}`;
    const html = `<p>Your OTP for email verification is: <strong>${otp}</strong></p>`;
    return await sendEmail(email, subject, text, html);
};

/* // Utility to generate and copy shareable link for a file
export const generateShareableLink = (fileId) => {
    const link = `${process.env.BASE_URL || 'https://yourdomain.com'}/share/file/${fileId}`;
    if (typeof window !== 'undefined' && window.navigator?.clipboard) {
        window.navigator.clipboard.writeText(link);
    }
    return link;
}; */