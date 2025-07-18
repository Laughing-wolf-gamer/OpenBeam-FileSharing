import svgCaptcha from 'svg-captcha';
import { v4 as uuidv4 } from 'uuid'; // install with: npm install uuid

const captchaMap = {};

// Generate and return captcha SVG with unique ID
export const getCaptcha = (req, res) => {
	const captcha = svgCaptcha.create({ 
		size: 6,
		noise: 7,
		color: true,
		background: '#ccf2ff' 
	});

	const id = uuidv4(); // generate unique ID

	captchaMap[id] = {
		text: captcha.text,
		expiresAt: Date.now() + 5 * 60 * 1000 // optional: expire in 5 mins
	};

	return res.status(200).json({ 
		id,
		data: captcha.data 
	});
};

// Validate captcha using ID
export const validateCaptcha = (req, res) => {
	const { id, captcha: userCaptcha } = req.body;

	if (!userCaptcha) {
		return res.status(400).json({ success: false, message: 'Please enter the CAPTCHA!' });
	}

	const storedEntry = captchaMap[id];
	if (!storedEntry) {
		return res.status(400).json({ success: false, message: 'CAPTCHA is expired or invalid!' });
	}

	// Optional: check expiry
	if (storedEntry.expiresAt < Date.now()) {
		delete captchaMap[id];
		return res.status(400).json({ success: false, message: 'CAPTCHA has expired!' });
	}

	if (userCaptcha.toLowerCase() !== storedEntry.text.toLowerCase()) {
		return res.status(400).json({ success: false, message: 'CAPTCHA verification failed!' });
	}

	// CAPTCHA verified – remove from map to prevent reuse
	delete captchaMap[id];
	return res.status(200).json({ success: true, message: 'CAPTCHA verified successfully!' });
};
