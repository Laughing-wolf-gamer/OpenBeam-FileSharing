import Payment from '../models/payment.model.js';

export const SUBSCRIPTION_FEATURES = Object.freeze({
	WORKSPACE_CREATE: 'workspace.create',
	FILE_REPLACE_KEEP_LINK: 'file.replace.keep-link',
	FILE_LIFECYCLE_ADVANCED: 'file.lifecycle.advanced',
});

const ALL_FEATURE_KEYS = Object.values(SUBSCRIPTION_FEATURES);
const DEFAULT_PREMIUM_FEATURES = new Set(ALL_FEATURE_KEYS);

export const isAdminRole = (role) => role === 'admin' || role === 'superadmin';

const normalizeEntitlements = (value) => {
	if (!Array.isArray(value)) return [];
	const allowed = new Set(ALL_FEATURE_KEYS);
	return value
		.map((item) => String(item || '').trim())
		.filter((item) => allowed.has(item));
};

const resolvePlanByPriceId = async (priceId) => {
	const normalizedPriceId = String(priceId || '').trim();
	if (!normalizedPriceId) return null;

	return Payment.findOne({
		$or: [
			{ priceId: normalizedPriceId },
			{ prodPriceId: normalizedPriceId },
		],
	})
		.select('name entitlements priceId prodPriceId')
		.lean();
};

export const buildEntitlementSnapshot = ({ user, plan = null }) => {
	const isAdmin = isAdminRole(user?.role);
	const hasSubscription = Boolean(user?.hasActiveSubscription) || isAdmin;

	let enabled = new Set();
	if (isAdmin) {
		enabled = new Set(ALL_FEATURE_KEYS);
	} else if (hasSubscription) {
		const planEntitlements = normalizeEntitlements(plan?.entitlements);
		enabled = planEntitlements.length > 0
			? new Set(planEntitlements)
			: new Set(DEFAULT_PREMIUM_FEATURES);
	}

	const features = ALL_FEATURE_KEYS.reduce((acc, key) => {
		acc[key] = enabled.has(key);
		return acc;
	}, {});

	return {
		tier: isAdmin ? 'admin' : (hasSubscription ? 'premium' : 'free'),
		hasActiveSubscription: hasSubscription,
		plan: plan ? {
			name: plan.name || null,
			priceId: plan.priceId || plan.prodPriceId || null,
		} : null,
		features,
		featureList: Array.from(enabled),
	};
};

export const getEntitlementSnapshotForUser = async (user) => {
	if (!user) return buildEntitlementSnapshot({ user: null });

	let plan = null;
	if (!isAdminRole(user.role) && user.hasActiveSubscription && user.priceId) {
		plan = await resolvePlanByPriceId(user.priceId);
	}

	return buildEntitlementSnapshot({ user, plan });
};

export const hasEntitlement = (snapshot, featureKey) => {
	if (!snapshot || !featureKey) return false;
	return Boolean(snapshot.features?.[featureKey]);
};

export const checkUserEntitlement = async (user, featureKey) => {
	const snapshot = await getEntitlementSnapshotForUser(user);
	return {
		allowed: hasEntitlement(snapshot, featureKey),
		snapshot,
	};
};
