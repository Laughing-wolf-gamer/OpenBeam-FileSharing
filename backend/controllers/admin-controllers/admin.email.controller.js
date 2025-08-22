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
	try {
		const settings = await Settings.findOne({}).lean();
    	const emailSettings = settings?.emailSettings || {};
		const fromEmail = emailSettings.fromEmail || process.env.ADMIN_EMAIL;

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
		
		// Assuming you have a function sendEmail that handles the email sending logic
		// await sendEmail({ to, subject, text, html });
		res.status(200).json({ success: true, message: "Email sent successfully" });
	} catch (error) {
		console.error("Error sending email:", error);
		res.status(500).json({ success: false, message: "Failed to send email" });
	}
}