import nodemailer from 'nodemailer';
import { promisify } from 'util';
import logger from './winston.utils.js';
import Settings from '../models/site.settings.model.js';
import { emailQueue } from '../lib/emailQueue.js';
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
            if (typeof smtpSecure === 'boolean') base.secure = smtpSecure;
        }
        base.auth = {
            user: smtpUser || process.env.ADMIN_EMAIL,
			pass: smtpPass || process.env.ADMIN_PASSWORD
        };
        if (base.port === undefined) {
            base.port = base.secure ? 8000 : 587;
        }
        if (base.secure === undefined) {
            base.secure = base.port === 8000;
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
	const settings = await Settings.findOne({}).lean();
    const emailSettings = settings?.emailSettings || {};
    const smtpPass = emailSettings.smtpPass;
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

export const sendEmail = async (to, subject, text, html = '', options = {}) => {
	// if(process.env.NODE_ENV !== 'production') return;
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

const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
}[char]));

export const sendVerificationEmail = async (email, code, { purpose = 'verification', expiresInMinutes = 10 } = {}) => {
    const purposeText = purpose === 'password-reset' ? 'reset your password' : 'verify your email address';
    const subject = purpose === 'password-reset' ? 'Reset your OpenBeam password' : 'Verify your OpenBeam email';
    const safeCode = escapeHtml(code);
    const text = `Use this code to ${purposeText}:\n\n${code}\n\nThis code expires in ${expiresInMinutes} minutes. If you did not request this, you can safely ignore this email.`;
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<title>${escapeHtml(subject)}</title>
<style>
body,table,td,a{-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%}
table{border-collapse:collapse;mso-table-lspace:0;mso-table-rspace:0}
@media only screen and (max-width:600px){.outer{padding:20px 12px!important}.card{padding:32px 24px!important}.code{font-size:22px!important;letter-spacing:3px!important}}
</style>
</head>
<body style="margin:0;padding:0;background-color:#f4f5f9;font-family:Arial,Helvetica,sans-serif;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;font-size:1px;line-height:1px;mso-hide:all;">Your secure OpenBeam code is inside. It expires in ${expiresInMinutes} minutes.</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#f4f5f9">
<tr><td class="outer" align="center" style="padding:40px 16px;">
<!--[if mso]><table role="presentation" width="520" align="center"><tr><td><![endif]-->
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:520px;">
<tr><td style="padding:0 32px 20px;">
<span style="font-size:24px;line-height:32px;font-weight:bold;letter-spacing:-1px;color:#20233d;">OpenBeam<span style="color:#4f46e5;">.</span></span>
</td></tr>
<tr><td style="height:5px;line-height:5px;font-size:1px;background:#4f46e5;border-radius:14px 14px 0 0;">&nbsp;</td></tr>
<tr><td class="card" bgcolor="#ffffff" style="padding:40px 40px 36px;border-radius:0 0 14px 14px;">
<p style="margin:0 0 14px;font-size:11px;line-height:18px;font-weight:bold;letter-spacing:1.8px;color:#4f46e5;">SECURE ACCOUNT CHECK</p>
<h1 style="margin:0 0 14px;font-size:28px;line-height:36px;letter-spacing:-0.6px;color:#20233d;">${purpose === 'password-reset' ? 'Reset your password' : 'Verify your email'}</h1>
<p style="margin:0 0 26px;font-size:15px;line-height:25px;color:#626b80;">Enter this one-time code to ${purposeText}. For your security, do not share it with anyone.</p>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#f5f6ff" style="border:1px solid #e2e5ff;border-radius:10px;">
<tr><td class="code" align="center" style="padding:20px 12px;font-family:Consolas,'Courier New',monospace;font-size:${String(code).length > 8 ? '16px' : '30px'};line-height:38px;font-weight:bold;letter-spacing:${String(code).length > 8 ? '1px' : '7px'};color:#3730a3;word-break:break-all;">${safeCode}</td></tr>
</table>
<p style="margin:20px 0 0;font-size:13px;line-height:21px;color:#697084;">This code expires in <strong style="color:#41495d;">${expiresInMinutes} minutes</strong>.</p>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-top:28px;border-top:1px solid #e8eaf0;">
<tr><td style="padding-top:20px;font-size:13px;line-height:21px;color:#7b8293;">If you did not request this, you can safely ignore this email. Your account remains secure.</td></tr>
</table>
</td></tr>
<tr><td align="center" style="padding:22px 24px 0;font-size:12px;line-height:20px;color:#858b9a;">OpenBeam &middot; A better way to share your work.</td></tr>
</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr></table>
</body>
</html>`;
    return await sendEmail(email, subject, text, html);
};
export const trySendingEmail = async (to, subject, text, html = '', options = {}) => {
	// if(process.env.NODE_ENV !== 'production') return;
	await emailQueue.add('send', { to, subject, text, html, options });
};