export const SUBSCRIPTION_FEATURES = Object.freeze({
	WORKSPACE_CREATE: 'workspace.create',
	FILE_REPLACE_KEEP_LINK: 'file.replace.keep-link',
	FILE_LIFECYCLE_ADVANCED: 'file.lifecycle.advanced',
});

const isAdminRole = (role) => role === 'admin' || role === 'superadmin';

export const hasSubscriptionFeature = (user, featureKey) => {
	if (!user || !featureKey) return false;
	if (isAdminRole(user.role)) return true;

	const entitlementValue = user?.entitlements?.features?.[featureKey];
	if (typeof entitlementValue === 'boolean') {
		return entitlementValue;
	}

	// Backward-compatible fallback while old sessions/user payloads are still in use.
	return Boolean(user.hasActiveSubscription);
};
