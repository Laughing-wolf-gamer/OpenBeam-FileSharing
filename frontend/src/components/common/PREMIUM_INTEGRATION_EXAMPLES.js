/**
 * PRACTICAL INTEGRATION EXAMPLES
 * 
 * Shows real-world usage of PremiumFeaturesBanner components
 * in different parts of the OpenBeam application
 */

// ============================================
// Example 1: Dashboard with Main Banner
// ============================================

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { PremiumFeaturesBanner, PremiumFeaturesCompact } from './PremiumFeaturesBanner';
import { hasSubscriptionFeature, SUBSCRIPTION_FEATURES } from '../../utils/subscriptionEntitlements';

export function DashboardWithPremiumBanner() {
  const navigate = useNavigate();
  const user = useSelector(state => state.user);

  const handleUpgradeClick = () => {
    navigate('/pricing');
    // Or use a modal:
    // dispatch(openUpgradeModal());
  };

  // Only show banner if user is not premium
  const isPremiumUser = user?.hasActiveSubscription || 
    hasSubscriptionFeature(user, SUBSCRIPTION_FEATURES.WORKSPACE_CREATE);

  return (
    <div className="space-y-8">
      {/* Welcome section */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          Welcome back, {user?.name}!
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-2">
          Manage your files and workspaces
        </p>
      </div>

      {/* Premium Banner - Only show to non-premium users */}
      {!isPremiumUser && (
        <PremiumFeaturesBanner
          onUpgradeClick={handleUpgradeClick}
          variant="default"
          animated={true}
        />
      )}

      {/* Rest of dashboard content */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Dashboard cards */}
      </div>
    </div>
  );
}

// ============================================
// Example 2: Workspace Page with Blocking
// ============================================

export function WorkspacePageWithPremiumCheck() {
  const navigate = useNavigate();
  const user = useSelector(state => state.user);
  const canCreateWorkspace = hasSubscriptionFeature(user, SUBSCRIPTION_FEATURES.WORKSPACE_CREATE);

  const handleCreateWorkspace = () => {
    if (!canCreateWorkspace) {
      navigate('/pricing', { state: { feature: 'workspace' } });
      return;
    }
    // Open create workspace modal
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Workspaces
        </h1>
        <button
          onClick={handleCreateWorkspace}
          className="px-4 py-2 bg-primary-600 text-white rounded-lg"
        >
          New Workspace
        </button>
      </div>

      {/* Show blocking message if user tries without premium */}
      {!canCreateWorkspace && (
        <PremiumFeaturesCompact
          feature="workspace"
          onUpgradeClick={() => navigate('/pricing')}
        />
      )}

      {/* Workspace list */}
      {canCreateWorkspace && (
        <div className="space-y-4">
          {/* Workspaces list items */}
        </div>
      )}
    </div>
  );
}

// ============================================
// Example 3: File Upload with Feature Check
// ============================================

export function FileUploadWithPremiumFeatures() {
  const navigate = useNavigate();
  const user = useSelector(state => state.user);
  const canReplaceFile = hasSubscriptionFeature(user, SUBSCRIPTION_FEATURES.FILE_REPLACE_KEEP_LINK);
  const canSetAdvancedLifecycle = hasSubscriptionFeature(user, SUBSCRIPTION_FEATURES.FILE_LIFECYCLE_ADVANCED);

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold text-gray-900 dark:text-white">
        Upload Files
      </h2>

      {/* Upload area */}
      <UploadDropZone />

      {/* Advanced options - show blocking message if not premium */}
      <div className="border-t pt-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Advanced Options
        </h3>

        {!canSetAdvancedLifecycle && (
          <PremiumFeaturesCompact
            feature="lifecycle"
            onUpgradeClick={() => navigate('/pricing')}
            className="mb-6"
          />
        )}

        {canSetAdvancedLifecycle && (
          <div className="space-y-4">
            <label className="block">
              <span className="text-gray-700 dark:text-gray-300">Expiration Date</span>
              <input type="date" className="mt-1 w-full" />
            </label>
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================
// Example 4: Pricing/Upgrade Page
// ============================================

export function PricingPageWithBanner() {
  const handleSelectPlan = (planId) => {
    // Handle plan selection - redirect to payment
    console.log('Selected plan:', planId);
  };

  return (
    <div className="space-y-12">
      {/* Hero */}
      <div className="text-center">
        <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
          Simple, transparent pricing
        </h1>
        <p className="text-xl text-gray-600 dark:text-gray-400">
          Choose the plan that fits your needs
        </p>
      </div>

      {/* Main Premium Banner - promote all features */}
      <PremiumFeaturesBanner
        onUpgradeClick={() => document.getElementById('plans').scrollIntoView()}
        variant="premium"
        animated={true}
      />

      {/* Pricing plans */}
      <div id="plans" className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Plan cards */}
      </div>
    </div>
  );
}

// ============================================
// Example 5: Settings with Premium Features List
// ============================================

import { PremiumBadge } from './PremiumFeaturesBanner';

export function SettingsPageWithPremiumFeatures() {
  const user = useSelector(state => state.user);

  const features = [
    {
      name: 'Basic File Upload',
      description: 'Upload and share files',
      premium: false,
      enabled: true
    },
    {
      name: 'Create Workspaces',
      description: 'Organize files into multiple workspaces',
      premium: true,
      enabled: hasSubscriptionFeature(user, SUBSCRIPTION_FEATURES.WORKSPACE_CREATE)
    },
    {
      name: 'File Replace',
      description: 'Replace files while keeping the same link',
      premium: true,
      enabled: hasSubscriptionFeature(user, SUBSCRIPTION_FEATURES.FILE_REPLACE_KEEP_LINK)
    },
    {
      name: 'Advanced Lifecycle Management',
      description: 'Set custom expiration and advanced options',
      premium: true,
      enabled: hasSubscriptionFeature(user, SUBSCRIPTION_FEATURES.FILE_LIFECYCLE_ADVANCED)
    }
  ];

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
        Settings
      </h1>

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-6">
          Available Features
        </h2>

        <div className="space-y-4">
          {features.map((feature) => (
            <div
              key={feature.name}
              className={`p-4 border rounded-lg ${
                feature.enabled
                  ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800'
                  : 'bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-gray-900 dark:text-white">
                      {feature.name}
                    </h3>
                    {feature.premium && !feature.enabled && (
                      <PremiumBadge size="sm" />
                    )}
                    {feature.premium && feature.enabled && (
                      <span className="text-xs px-2 py-1 bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-300 rounded-full">
                        Active
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                    {feature.description}
                  </p>
                </div>
                <div className="ml-4">
                  <span className={`text-sm font-medium ${
                    feature.enabled
                      ? 'text-green-600 dark:text-green-400'
                      : 'text-gray-500 dark:text-gray-400'
                  }`}>
                    {feature.enabled ? '✓ Enabled' : '○ Disabled'}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ============================================
// Example 6: Modal - Feature Upsell
// ============================================

export function FeatureUpsellModal({ feature, onClose, onUpgradeClick }) {
  const modalContent = {
    workspace: {
      title: 'Create Workspaces with Premium',
      description: 'Organize your files across multiple workspaces for better management and collaboration.',
      benefits: [
        'Create unlimited workspaces',
        'Organize by project or team',
        'Manage permissions per workspace',
        'Share workspace links'
      ]
    },
    replace: {
      title: 'File Replace with Premium',
      description: 'Replace files while keeping the same shareable link - perfect for updating documents.',
      benefits: [
        'Keep the same download link',
        'Update files without breaking links',
        'Maintain download statistics',
        'Automatic version management'
      ]
    },
    lifecycle: {
      title: 'Advanced File Lifecycle',
      description: 'Set custom expiration dates and advanced file management options.',
      benefits: [
        'Set custom expiration dates',
        'Automatic file deletion',
        'Password protection',
        'Download limits'
      ]
    }
  };

  const content = modalContent[feature] || modalContent.workspace;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg max-w-md w-full p-6">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
          {content.title}
        </h2>
        <p className="text-gray-600 dark:text-gray-400 mb-6">
          {content.description}
        </p>

        <div className="space-y-2 mb-6">
          <h3 className="font-semibold text-gray-900 dark:text-white text-sm">
            Benefits:
          </h3>
          {content.benefits.map((benefit, index) => (
            <div key={index} className="flex items-center gap-2 text-sm">
              <span className="text-green-500">✓</span>
              <span className="text-gray-700 dark:text-gray-300">{benefit}</span>
            </div>
          ))}
        </div>

        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
          >
            Maybe Later
          </button>
          <button
            onClick={onUpgradeClick}
            className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
          >
            Upgrade Now
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================
// Usage in Redux Actions/Middleware
// ============================================

/**
 * Example: Dispatch action to show premium modal when user tries premium feature
 */

export const showPremiumFeatureModal = (feature) => ({
  type: 'SHOW_PREMIUM_MODAL',
  payload: { feature }
});

export const closePremiumModal = () => ({
  type: 'CLOSE_PREMIUM_MODAL'
});

/**
 * Example: Middleware to check premium before action
 */

export const checkPremiumFeature = (featureKey) => (dispatch, getState) => {
  const state = getState();
  const user = state.user;

  if (!hasSubscriptionFeature(user, featureKey)) {
    dispatch(showPremiumFeatureModal(featureKey));
    return false;
  }

  return true;
};

// ============================================
// Export all examples
// ============================================

export const INTEGRATION_EXAMPLES = {
  DashboardWithPremiumBanner,
  WorkspacePageWithPremiumCheck,
  FileUploadWithPremiumFeatures,
  PricingPageWithBanner,
  SettingsPageWithPremiumFeatures,
  FeatureUpsellModal
};
