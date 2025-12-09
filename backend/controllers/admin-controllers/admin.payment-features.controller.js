import PaymentFeatures from '../../models/payment.features.model.js';

export async function getPaymentFeatures(req, res) {
	const doc = await PaymentFeatures.findOne().lean();
	res.json({ success: true, data: doc || { limitations: null, features: [] } });
}

export async function upsertPaymentFeatures(req, res) {
	const { limitations, features } = req.body;
	if (limitations && typeof limitations !== 'object') {
		return res.status(400).json({ success: false, message: 'limitations must be an object' });
	}
	if (features && !Array.isArray(features)) {
		return res.status(400).json({ success: false, message: 'features must be an array' });
	}
	const doc = await PaymentFeatures.findOne();
	if (doc) {
		if (limitations !== undefined) doc.limitations = limitations;
		if (features !== undefined) doc.features = features;
		await doc.save();
		return res.json({ success: true, data: doc });
	}
	const created = await PaymentFeatures.create({
		limitations: limitations || {
			storage: '10 GB',
			fileSize: '1 GB',
			transfers: '50/month',
			users: '1 user',
			support: 'Email support',
		},
		features: features || [],
	});
	res.status(201).json({ success: true, data: created });
}