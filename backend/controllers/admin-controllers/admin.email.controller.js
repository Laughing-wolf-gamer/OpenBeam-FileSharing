import { sendEmail } from "../../lib/email.controller.js";
import { getSettingsFull } from "../../lib/other.utils.js";
import logger from "../../lib/winston.utils.js";
import EmailModel from "../../models/email.model.js";
import User from "../../models/user.model.js";
import { emailTemplateOptions, renderAdminEmail } from '../../templates/adminEmailTemplates.js';
export const listEmailTemplates = (req, res) => {
	res.json({ success: true, templates: emailTemplateOptions });
};

export const previewEmailTemplate = async (req, res) => {
	const settings = await getSettingsFull();
	if (!settings) return res.status(500).json({ success: false, message: 'Failed to retrieve settings' });
	const rendered = renderAdminEmail(req.body, settings);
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

	const { html, text, templateId } = renderAdminEmail(req.body, settings);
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
