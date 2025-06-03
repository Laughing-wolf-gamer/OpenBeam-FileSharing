import Settings from "../../models/site.settings.model.js";

export const updateMaximumFileSize = async (req, res) => {
	const { maxFileSize } = req.body;
	const settings = await Settings.findOneAndUpdate(
		{ name: 'maxFileSize' },
		{ value: maxFileSize },
		{ upsert: true }
	);
	res.status(200).json({
		success: true,
		message: 'Maximum file size updated successfully',
		settings,
	});
};

export const updateExpirationDate = async (req, res) => {
	const { defaultExpiration } = req.body;
	const settings = await Settings.findOneAndUpdate(
		{ name: 'defaultExpiration' },
		{ value: defaultExpiration },
		{ upsert: true }
	);
	res.status(200).json({
		success: true,
		message: 'Expiration date updated successfully',
		settings,
	});
};

export const updateExpirationTimePresets = async(req,res)=>{
	const {expirationTimePresets} = req.body;
	const settings = await Settings.findOneAndUpdate(
		{ name: 'expirationTimePresets' },
		{ value: expirationTimePresets },
		{ upsert: true }
	);
	res.status(200).json({
		success: true,
		message: 'Expiration time presets updated successfully',
		settings,
	});
}

export const updateFileShareNotifiTemplate = async(req,res)=>{
	const {fileShareNotifiTemplate} = req.body;
	const settings = await Settings.findOneAndUpdate(
		{ name: 'fileShareNotifiTemplate' },
		{ value: fileShareNotifiTemplate },
		{ upsert: true }
	);
	res.status(200).json({
		success: true,
		message: 'File share notification template updated successfully',
		settings,
	});
}

export const updatePasswordDeliveryNotifiTemplate = async(req,res)=>{
	const {allowPasswordProtection} = req.body;
	const settings = await Settings.findOneAndUpdate(
		{ name: 'allowPasswordProtection' },
		{ value: allowPasswordProtection },
		{ upsert: true }
	);
	res.status(200).json({
		success: true,
		message: 'Allow password protection updated successfully',
		settings,
	});
}

export const updatePasswordProtection = async(req,res)=>{
	const {passwordProtection} = req.body;
	const settings = await Settings.findOneAndUpdate(
		{ name: 'passwordProtection' },
		{ value: passwordProtection },
		{ upsert: true }
	);
	res.status(200).json({
		success: true,
		message: 'Password protection updated successfully',
		settings,
	});
}

export const updateNotifyOnDownload = async(req,res)=>{
	const {notifyOnDownload} = req.body;
	const settings = await Settings.findOneAndUpdate(
		{ name: 'notifyOnDownload' },
		{ value: notifyOnDownload },
		{ upsert: true }
	);
	res.status(200).json({
		success: true,
		message: 'Notify on download updated successfully',
		settings,
	});
}