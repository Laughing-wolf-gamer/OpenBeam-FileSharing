import nodemailer from 'nodemailer';
import { promisify } from 'util';
import logger from './winston.utils.js';

// Setup nodemailer transport
const transporter = nodemailer.createTransport({
    service: 'gmail', // Replace with your email provider (Gmail, SendGrid, etc.)
    secure: true,
    port: 8000,
    auth: {
        user: process.env.ADMIN_EMAIL,
        pass: process.env.ADMIN_PASSWORD
    },
});

const sendMailAsync = promisify(transporter.sendMail.bind(transporter));

// Generic function to send an email
export const sendEmail = async (to, subject, text, html = '') => {
    const mailOptions = {
        from: process.env.ADMIN_EMAIL,
        to,
        subject,
        text,
        html,
    };
    try {
        const response = await sendMailAsync(mailOptions);
		logger.info("Email Sent Response: ",response);
        return true;
    } catch (error) {
        logger.error('Error sending email:', error.message);
        return false;
    }
};
export const sendVerificationEmail = async (email, otp) => {
    const subject = 'Email OTP Verification';
    const text = `Your OTP is: ${otp}`;
    const html = `<p>Your OTP for email verification is: <strong>${otp}</strong></p>`;
    return await sendEmail(email, subject, text, html);
};