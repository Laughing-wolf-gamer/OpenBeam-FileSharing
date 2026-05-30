import logger from '../../lib/winston.utils.js';
import Payment from '../../models/payment.model.js';

const DEFAULT_LIMITATIONS = {
	storage: '10 GB',
	fileSize: '1 GB',
	transfers: '50/month',
	users: '1 user',
	support: 'Email support',
};

function validatePayload(body, isCreate = true) {
	const errors = [];

	// Required fields on create
	if (isCreate) {
		['name', 'description', 'billingPeriod', 'priceId', 'priceLink'].forEach((k) => {
		if (typeof body[k] !== 'string' || !body[k]?.trim()) errors.push(`${k} is required`);
		});
		if (typeof body.price !== 'number' || Number.isNaN(body.price)) errors.push('price must be a number');
		if (typeof body.originalPrice !== 'number' || Number.isNaN(body.originalPrice)) errors.push('originalPrice must be a number');
	}

	// Optional provided fields validation
	if (body.price != null && typeof body.price !== 'number') errors.push('price must be a number');
	if (body.originalPrice != null && typeof body.originalPrice !== 'number') errors.push('originalPrice must be a number');
	if (body.priceType && !['one-time', 'recurring'].includes(body.priceType)) errors.push('priceType must be one-time or recurring');
	if (body.tokenAmount != null && typeof body.tokenAmount !== 'number') errors.push('tokenAmount must be a number');
	if (body.tokenGrantCadence && !['once', 'billing-cycle'].includes(body.tokenGrantCadence)) {
		errors.push('tokenGrantCadence must be once or billing-cycle');
	}
	if (body.prodPriceId != null && typeof body.prodPriceId !== 'string') errors.push('prodPriceId must be a string');
	if (body.features && !Array.isArray(body.features)) errors.push('features must be an array of strings');
	if (body.entitlements && !Array.isArray(body.entitlements)) errors.push('entitlements must be an array of strings');
	if (body.limitations && typeof body.limitations !== 'object') errors.push('limitations must be an object');
	if (body.order != null && typeof body.order !== 'number') errors.push('order must be a number');

	return errors;
}

export async function getAllPlans(req, res) {
	const plans = await Payment.find({}).sort({ order: 1, createdAt: 1 });
	res.json({ success: true, data: plans });
}

export async function createPlan(req, res) {
	const payload = req.body;
	logger.info('Creating new pricing plan with payload:', payload);
	// const errors = validatePayload(payload, true);

	const plan = await Payment.create({
		name: payload.name,
		description: payload.description,
		price: payload.price,
		billingPeriod: payload.billingPeriod,
		originalPrice: payload.originalPrice,
		trialDays: payload.trialDays ?? 0,

		popular: !!payload.popular,

		priceType: payload.priceType ?? 'recurring',
		tokenAmount: payload.tokenAmount ?? null,
		tokenGrantCadence: payload.tokenGrantCadence,
		priceId: payload.priceId,
		prodPriceId: payload.prodPriceId,
		priceLink: payload.priceLink,

		visible: payload.visible ?? true,
		order: typeof payload.order === 'number' ? payload.order : 1,
		entitlements: Array.isArray(payload.entitlements) ? payload.entitlements : undefined,
	});

	res.status(201).json({ success: true, message: 'Plan created successfully', data: plan });
}

export async function updatePlan(req, res) {
	const { id } = req.params;
	const payload = req.body;
	const updates = {};
	[
		'name',
		'description',
		'billingPeriod',
		'buttonText',
		'buttonLink',
		'priceType',
		'priceId',
		'prodPriceId',
		'priceLink',
		"pricing",
		"trialDays",
		'tokenGrantCadence',
	].forEach((k) => {
		if (payload[k] !== undefined) updates[k] = payload[k];
	});

	if (payload.price !== undefined) updates.price = Number(payload.price);
	if (payload.originalPrice !== undefined) updates.originalPrice = Number(payload.originalPrice);
	if (payload.tokenAmount !== undefined) updates.tokenAmount = payload.tokenAmount == null ? null : Number(payload.tokenAmount);
	if (payload.popular !== undefined) updates.popular = !!payload.popular;
	if (payload.visible !== undefined) updates.visible = !!payload.visible;
	if (payload.order !== undefined) updates.order = Number(payload.order);
	if(payload.priceType !== undefined) updates.priceType = payload.priceType;
	if(payload.trialDays !== undefined) updates.trialDays = Number(payload.trialDays);

	if (payload.features !== undefined) {
		updates.features = Array.isArray(payload.features) ? payload.features : [];
	}

	if (payload.limitations !== undefined) {
		updates.limitations = {
			...DEFAULT_LIMITATIONS,
			...(payload.limitations || {}),
		};
	}

	if (payload.entitlements !== undefined) {
		updates.entitlements = Array.isArray(payload.entitlements) ? payload.entitlements : [];
	}

	const plan = await Payment.findByIdAndUpdate(id, updates, { new: true });
	if (!plan) return res.status(404).json({ success: false, message: 'Plan not found' });
	res.json({ success: true, data: plan });
}

export async function deletePlan(req, res) {
	const { id } = req.params;
	const plan = await Payment.findByIdAndDelete(id);
	if (!plan) return res.status(404).json({ success: false, message: 'Plan not found' });
	res.json({ success: true, message: 'Deleted', data: plan });
}

export async function updateVisibility(req, res) {
	const { id } = req.params;
	const { visible } = req.body;
	const plan = await Payment.findByIdAndUpdate(id, { visible: !!visible }, { new: true });
	if (!plan) return res.status(404).json({ success: false, message: 'Plan not found' });
	res.json({ success: true, data: plan });
}

export async function updateOrder(req, res) {
		const { orders } = req.body;
		if (!Array.isArray(orders)) {
			return res.status(400).json({ success: false, message: 'orders must be an array' });
		}
		const ops = orders.map(({ id, order }) =>
			Payment.findByIdAndUpdate(id, { order: Number(order) }, { new: true })
		);
		const updated = await Promise.all(ops);
		res.json({ success: true, data: updated });
}

export async function setPlanFeatures(req, res) {
	const { id } = req.params;
	const { features } = req.body;
	if (!Array.isArray(features)) {
		return res.status(400).json({ success: false, message: 'features must be an array of strings' });
	}
	const plan = await Payment.findByIdAndUpdate(id, { features }, { new: true });
	if (!plan) return res.status(404).json({ success: false, message: 'Plan not found' });
	res.json({ success: true, data: plan });
}

export async function setPlanLimitations(req, res) {
	const { id } = req.params;
	const { limitations } = req.body;
	if (!limitations || typeof limitations !== 'object') {
		return res.status(400).json({ success: false, message: 'limitations must be an object' });
	}
	const plan = await Payment.findByIdAndUpdate(id, { limitations }, { new: true });
	if (!plan) return res.status(404).json({ success: false, message: 'Plan not found' });
	res.json({ success: true, data: plan });
}