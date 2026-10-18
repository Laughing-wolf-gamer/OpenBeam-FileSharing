import { sendEmail } from "../../lib/email.controller.js";
import { getSettingsFull } from "../../lib/other.utils.js";
import logger from "../../lib/winston.utils.js";
import EmailModel from "../../models/email.model.js";
import User from "../../models/user.model.js";
import { emailTemplateOptions, renderAdminEmail } from '../../templates/adminEmailTemplates.js';
const styleLinksAsButtons = (html) => {
	if (!html) return html;

	return html.replace(
		/<a\s+([^>]*href="[^"]+"[^>]*)>/gi,
		(match, attrs) => {
			return `<a ${attrs} target="_blank" style="
				background:#2563eb;
				color:#ffffff;
				padding:12px 22px;
				text-decoration:none;
				border-radius:8px;
				font-weight:600;
				display:inline-block;
				font-size:14px;
				margin-top:12px;
			">`;
		}
	);
};
const convertLinksToButtons = (html) => {
	if (!html) return html;

	html = html.replace(
		/<a\s+href="([^"]+)"[^>]*>(.*?)<\/a>/gi,
		(match, url, text) => {
			return `
			<table cellpadding="0" cellspacing="0" role="presentation" style="margin:20px 0;">
				<tr>
					<td align="center">
						<a href="${url}" target="_blank" style="
							background:#2563eb;
							color:#ffffff;
							padding:12px 22px;
							text-decoration:none;
							border-radius:8px;
							font-weight:600;
							display:inline-block;
							font-size:14px;
						">
							${text}
						</a>
					</td>
				</tr>
			</table>
			`;
		}
	);

	// Convert raw URLs into buttons
	html = html.replace(
		/(https?:\/\/[^\s<]+)/gi,
		(url) => {
			return `
			<table cellpadding="0" cellspacing="0" role="presentation" style="margin:20px 0;">
				<tr>
					<td align="center">
						<a href="${url}" target="_blank" style="
							background:#2563eb;
							color:#ffffff;
							padding:12px 22px;
							text-decoration:none;
							border-radius:8px;
							font-weight:600;
							display:inline-block;
							font-size:14px;
						">
							Open Link
						</a>
					</td>
				</tr>
			</table>
			`;
		}
	);

	return html;
};

const buildEmailTemplate = ({
	type,
	subject,
	content,
	brandName,
	logoUrl
}) => {

	const themes = {
		promotion: {
			badge: "Promotion",
			color: "#2563eb"
		},
		notification: {
			badge: "Notification",
			color: "#059669"
		},
		alert: {
			badge: "Important Alert",
			color: "#dc2626"
		},
		default: {
			badge: "Message",
			color: "#2563eb"
		}
	};

	const theme = themes[type] || themes.default;

	return `
<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${subject}</title>
</head>

<body style="
	margin:0;
	padding:0;
	background:#f3f6fb;
	font-family: Arial, Helvetica, sans-serif;
">

<table width="100%" cellpadding="0" cellspacing="0" style="padding:24px 0;">
<tr>
<td align="center">

<table width="600" cellpadding="0" cellspacing="0" style="
	background:#ffffff;
	border-radius:14px;
	overflow:hidden;
	border:1px solid #e5e7eb;
">

<!-- Header -->
<tr>
<td style="
	background: linear-gradient(90deg, #2563eb, #059669);
	padding:18px 24px;
	color:#ffffff;
">

<table width="100%">
<tr>

<td style="
	font-size:20px;
	font-weight:bold;
">

${logoUrl ? `
<img src="${logoUrl}" alt="${brandName}" style="
	height:32px;
	vertical-align:middle;
	margin-right:8px;
">
` : ""}

${brandName}

</td>

<td align="right">

<span style="
	background:rgba(255,255,255,0.15);
	padding:6px 12px;
	border-radius:999px;
	font-size:12px;
">

${theme.badge}

</span>

</td>

</tr>
</table>

</td>
</tr>

<!-- Subject -->
<tr>
<td style="
	padding:28px 28px 10px 28px;
	font-size:22px;
	font-weight:600;
	color:#111827;
">

${subject}

</td>
</tr>

<!-- Divider -->
<tr>
<td style="padding:0 28px;">
<div style="
	height:2px;
	background:${theme.color};
	width:60px;
	border-radius:4px;
"></div>
</td>
</tr>

<!-- Content -->
<tr>
<td style="
	padding:20px 28px;
	font-size:16px;
	line-height:1.7;
	color:#374151;
">

${styleLinksAsButtons(content)}

</td>
</tr>

<!-- Footer -->
<tr>
<td style="
	background:#f9fafb;
	padding:24px 28px;
	text-align:center;
	font-size:13px;
	color:#6b7280;
">

<strong style="color:#111827;">
${brandName}
</strong>

<br><br>

This email was sent from the ${brandName} system.

<br><br>

Need help?  
Reply to this email or contact support.

<br><br>

<span style="color:#9ca3af;">
© ${new Date().getFullYear()} ${brandName}
</span>

</td>
</tr>

</table>

</td>
</tr>
</table>

</body>
</html>
`;
};
export const listEmailTemplates = (req, res) => {
	res.json({ success: true, templates: emailTemplateOptions });
};

export const previewEmailTemplate = async (req, res) => {
	const settings = await getSettingsFull();
	if (!settings) return res.status(500).json({ success: false, message: 'Failed to retrieve settings' });
	const rendered = renderAdminEmail(req.body, settings, buildEmailTemplate);
	res.json({ success: true, ...rendered });
};

export const adminSendEmail = async (req, res) => {
	const {
		to,
		sendToAll,
		type,
		cc,
		bcc,
		subject,
		content,
		priority
	} = req.body;
	if (typeof subject !== 'string' || !subject.trim() || typeof content !== 'string' || !content.trim()) {
		return res.status(400).json({ success: false, message: 'Subject and content are required' });
	}

	const settings = await getSettingsFull();

	if (!settings)
		return res.status(500).json({
			success: false,
			message: "Failed to retrieve settings"
		});

	const emailSettings = settings?.emailSettings || {};

	const fromEmail =
		emailSettings.fromEmail || process.env.ADMIN_EMAIL;

	const { html, text, templateId } = renderAdminEmail(req.body, settings, buildEmailTemplate);
	let emails = [];
	if (sendToAll) {
		const users = await User.find({
			isBanned: {
				$ne: true
			},
			email: { $exists: true, $ne: "" }
		}).select("email").lean();
		emails = users.map(u => u.email);
	}else{
		emails = (Array.isArray(to) ? to : String(to || '').split(',')).map(email => email.trim()).filter(Boolean);
	}
	if(emails.length === 0){
		return res.status(400).json({
			success:false,
			message:"No recipients found"
		});
	}
	await Promise.all(
		emails.map(email =>
			sendEmail(
				email,
				subject,
				text,
				html,
				{
					cc,
					bcc,
					priority
				}
			)
		)
	);

	if(!sendToAll){
		await EmailModel.create({
			to: emails,
			type: ['promotional', 'transactional', 'notification'].includes(type) ? type : 'promotional',
			templateId,
			cc: Array.isArray(cc) ? cc.join(', ') : cc,
			bcc: Array.isArray(bcc) ? bcc.join(', ') : bcc,
			subject,
			content,
			priority,
			from: fromEmail
		});
	}
	logger.info("Sending Email to: ",{to,sendToAll});
	res.status(200).json({
		success: true,
		message: "Email sent successfully",
	});
};

export const deleteEmailById = async(req,res)=>{
	const {id} = req.params;
	const email = await EmailModel.findByIdAndDelete(id);
	if(!email){
		return res.status(404).json({success:false,message:"Email not found"});
	}
	res.status(200).json({success:true,message:"Email deleted successfully",email});
}
export const deleteEmailBulk = async(req,res)=>{
	const {ids} = req.body;
	if(!Array.isArray(ids) || ids.length === 0){
		return res.status(400).json({success:false,message:"Invalid request"});
	}
	const result = await EmailModel.deleteMany({_id:{$in:ids}});
	res.status(200).json({success:true,message:"Emails deleted successfully",count:result.deletedCount});
}
export const getEmailById = async(req,res)=>{
	const {id} = req.params;
	const email = await EmailModel.findById(id);
	if(!email){
		return res.status(404).json({success:false,message:"Email not found"});
	}
	res.status(200).json({success:true,message:'Fetched email successfully',email});
}
export const fetchAllSentEmails = async(req,res)=>{
	const{page,limit} = req.query;
	const pageInt = parseInt(page) || 1;
	const limitInt = parseInt(limit) || 10;
	const filter = {};
	const[total,allEmails] = await Promise.all([
		EmailModel.countDocuments(filter),
		EmailModel.find(filter)
			.sort({ createdAt: -1 })
			.skip((pageInt - 1) * limitInt)
			.limit(limitInt)
	]);

	res.status(200).json({
		success: true,
		message:'Fetched all sent emails successfully',
		allEmails,
		pagination:{
			total,
			page: pageInt,
			limit: limitInt,
			totalPages: Math.ceil(total / limitInt)
		}
	});
}
