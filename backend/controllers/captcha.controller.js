import svgCaptcha from 'svg-captcha'; 

export const getCaptcha = (req, res) => {
	const captcha = svgCaptcha.create({ 
		size: 6,
		noise: 7,
		color: true,
		background: '#ccf2ff' 
	});
	req.session.captcha = captcha.text;
	return res.type('svg').status(200).send(captcha.data);
};

export const validateCaptcha = (req, res) => {
	const userCaptcha = req.body.captcha;
	const storedCaptcha = req.session.captcha;
	console.log("userCaptcha", userCaptcha, "storedCaptcha", storedCaptcha,req.session);
	if(!userCaptcha) return res.status(400).json({ success: false, message: 'Please enter the CAPTCHA!' });
	if (!storedCaptcha) return res.status(400).json({ success: false, message: 'CAPTCHA is expired!' });

	if (userCaptcha.toLowerCase() !== storedCaptcha.toLowerCase()) {
		return res.status(400).json({ success: false, message: 'CAPTCHA verification failed!' });
	}
	return res.status(200).json({ success: true, message: 'CAPTCHA verified successfully!' });
};
