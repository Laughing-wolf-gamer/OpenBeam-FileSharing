import mongoose from "mongoose";


const emailSchema = new mongoose.Schema({
	from: { type: String, required: true },
	type: { type: String, enum: ['promotional', 'transactional', 'notification'], default: 'transactional' },
	templateId: { type: String, enum: ['default', 'newsletter', 'promotion', 'notification', 'alert'], default: 'default' },
	to: [{ type: String, required: true }],
	cc: { type: String },
	bcc: { type: String },
	subject: { type: String, required: true },
	content: { type: String, required: true },
	priority: { type: String, enum: ['low', 'normal', 'high'], default: 'normal' },
	attachments: [{ filename: String, path: String }],
	status: { type: String, enum: ['draft', 'sent', 'failed'], default: 'draft' },
},{ timestamps: true });

const EmailModel = mongoose.model("Email", emailSchema);
export default EmailModel;
