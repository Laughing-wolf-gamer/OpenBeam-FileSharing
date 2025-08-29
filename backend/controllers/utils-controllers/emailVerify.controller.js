import { sendVerificationEmail } from "../../lib/email.controller.js";
import { generateOTP } from "../../lib/utils/keepAlive.utils.js";
import logger from "../../lib/winston.utils.js";

const emailOtpStore = {};

export const sendEmailOtp = async (req, res) => {
	const { email } = req.body;
	logger.info(`Validating email domain for: ${email}`);

	// Basic email format check
	const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
	if (!email || !emailRegex.test(email)) {
		logger.error(`Invalid email format: ${email}`);
		return res.status(400).json({ success: false, message: 'Invalid format' });
	}

	const domain = email.split('@')[1];
	const disposableDomains = ['mailinator.com', 'tempmail.com', '10minutemail.com','doodrops.org'];
	if (disposableDomains.includes(domain)) {
		logger.warn(`Disposable email domain blocked: ${domain}`);
		return res.status(400).json({ success: false, message: 'Disposable domain' });
	}

	// Generate OTP
	const otp = generateOTP(6);
	emailOtpStore[email] = otp;
	// TODO: Send OTP to email (integrate with email service)
	logger.info(`OTP for ${email}: ${otp}`);
	await sendVerificationEmail(email, otp);
	return res.status(200).json({success: true, message: 'OTP sent' });
};

export const verifyEmailOtp = (req, res) => {
	const { email, otp } = req.body;
	if (!email || !otp) {
		return res.status(400).json({ verified: false, message: 'Email and OTP required' });
	}
	if (emailOtpStore[email] && emailOtpStore[email] === otp) {
		delete emailOtpStore[email];
		return res.status(200).json({ verified: true });
	} else {
		return res.status(400).json({ verified: false, message: 'Invalid OTP' });
	}
}
