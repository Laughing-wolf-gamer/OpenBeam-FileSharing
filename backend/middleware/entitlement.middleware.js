import User from '../models/user.model.js';
import { trackPremiumService } from '../lib/adminActivity.js';
import { checkUserEntitlement } from '../lib/subscriptionEntitlements.js';

export const requireEntitlement = (featureKey) => async (req, res, next) => {
	const userId = req.user?.id;
	if (!userId) {
		return res.status(401).json({ success: false, message: 'Unauthorized' });
	}

	const user = await User.findById(userId)
		.select('_id role hasActiveSubscription priceId')
		.lean();

	if (!user) {
		return res.status(404).json({ success: false, message: 'User not found' });
	}

	const { allowed, snapshot } = await checkUserEntitlement(user, featureKey);
	req.entitlements = snapshot;

	if (!allowed) {
		return res.status(403).json({
			success: false,
			code: 'PREMIUM_FEATURE_REQUIRED',
			feature: featureKey,
			message: 'This feature requires an eligible subscription plan.',
			upgradePath: '/pricing',
		});
	}

	trackPremiumService(featureKey)(req, res, next);
};
