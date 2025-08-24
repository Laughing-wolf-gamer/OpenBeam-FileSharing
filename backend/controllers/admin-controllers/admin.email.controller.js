import { sendEmail } from "../../lib/email.controller.js";
import EmailModel from "../../models/email.model.js";
import Settings from "../../models/site.settings.model.js";



export const adminSendEmail = async(req,res)=>{
	const {
		to,
		type,
		cc,
		bcc,
		subject,
		content,
		priority,
	} = req.body;
	const settings = await Settings.findOne({}).lean();
	const emailSettings = settings?.emailSettings || {};
	const fromEmail = emailSettings.fromEmail || process.env.ADMIN_EMAIL;
	console.log("Email: ",req.body,fromEmail);
	let html = '';
	if (type === 'promotion') {
		html = `<div style="font-family:sans-serif;padding:24px;background:#f8fafc;color:#222">
			<h2 style="color:#2563eb">${subject}</h2>
			<div style="margin-top:16px;font-size:16px;">${content}</div>
			<div style="margin-top:32px;font-size:13px;color:#888;">Enjoy exclusive offers and updates from File Storage App!</div>
		</div>`;
	} else if (type === 'notification') {
		html = `<div style="font-family:sans-serif;padding:24px;background:#f3f4f6;color:#222">
			<h2 style="color:#059669">${subject}</h2>
			<div style="margin-top:16px;font-size:16px;">${content}</div>
			<div style="margin-top:32px;font-size:13px;color:#888;">This is a notification from File Storage App.</div>
		</div>`;
	} else if (type === 'alert') {
		html = `<div style="font-family:sans-serif;padding:24px;background:#fef2f2;color:#b91c1c">
			<h2 style="color:#b91c1c">${subject}</h2>
			<div style="margin-top:16px;font-size:16px;">${content}</div>
			<div style="margin-top:32px;font-size:13px;color:#b91c1c;">Please review this alert from File Storage App.</div>
		</div>`;
	} else {
		html = `<div style="font-family:sans-serif;padding:24px;background:#fff;color:#222">
			<h2>${subject}</h2>
			<div style="margin-top:16px;font-size:16px;">${content}</div>
		</div>`;
	}
	// Assuming you have a function sendEmail that handles the email sending logic
	const emailPromise = to.map(async(email) => {
		sendEmail(email, subject, '', html ,{
			cc,
			bcc
		});
	});
	await Promise.all(emailPromise);

	const newEmailSent = await EmailModel.create({
		to,
		type,
		cc,
		bcc,
		subject,
		content,
		priority,
		from: fromEmail
	});
	res.status(200).json({ success: true, message: "Email sent successfully", email: newEmailSent });
}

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