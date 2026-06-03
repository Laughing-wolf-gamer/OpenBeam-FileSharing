import React from 'react';
import { PremiumFeaturesBanner, PremiumFeaturesCompact, PremiumBadge } from '../common/PremiumFeaturesBanner';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/Card';

/**
 * Demo page showcasing all Premium Features Banner components
 * Usage: Import and use in your application
 */

export const PremiumFeaturesDemo = () => {
	const handleUpgradeClick = () => {
		console.log('Upgrade clicked - navigate to pricing page');
		// Navigate to pricing page or show upgrade modal
		// navigate('/pricing');
	};

	return (
		<div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-12 px-4 sm:px-6 lg:px-8">
			<div className="max-w-6xl mx-auto space-y-12">
				{/* Header */}
				<div className="text-center">
					<h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
						Premium Features Banner Components
					</h1>
					<p className="text-lg text-gray-600 dark:text-gray-400">
						Multiple variants for different use cases and contexts
					</p>
				</div>

				{/* Default Banner */}
				<div>
					<h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
						Default Banner (Animated)
					</h2>
					<p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
						Full-featured banner with all premium features displayed, animated entrance
					</p>
					<PremiumFeaturesBanner
						onUpgradeClick={handleUpgradeClick}
						variant="default"
						animated={true}
					/>
				</div>

				{/* Premium Variant */}
				<div>
					<h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
						Premium Variant
					</h2>
					<p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
						Gold/amber gradient for special promotions
					</p>
					<PremiumFeaturesBanner
						onUpgradeClick={handleUpgradeClick}
						variant="premium"
						animated={true}
					/>
				</div>

				{/* Dark Variant */}
				<div>
					<h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
						Dark Variant
					</h2>
					<p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
						Sleek dark background for contrast
					</p>
					<PremiumFeaturesBanner
						onUpgradeClick={handleUpgradeClick}
						variant="dark"
						animated={true}
					/>
				</div>

				{/* Compact Variants */}
				<div>
					<h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
						Compact Inline Banners
					</h2>
					<p className="text-sm text-gray-600 dark:text-gray-400 mb-6">
						Use these when a user tries to access a premium feature
					</p>
					<div className="space-y-4">
						<div>
							<p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
								Workspace Feature:
							</p>
							<PremiumFeaturesCompact
								feature="workspace"
								onUpgradeClick={handleUpgradeClick}
							/>
						</div>
						<div>
							<p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
								File Replace Feature:
							</p>
							<PremiumFeaturesCompact
								feature="replace"
								onUpgradeClick={handleUpgradeClick}
							/>
						</div>
						<div>
							<p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
								Advanced Lifecycle Feature:
							</p>
							<PremiumFeaturesCompact
								feature="lifecycle"
								onUpgradeClick={handleUpgradeClick}
							/>
						</div>
					</div>
				</div>

				{/* Badge Variants */}
				<div>
					<h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
						Premium Badges
					</h2>
					<p className="text-sm text-gray-600 dark:text-gray-400 mb-6">
						Inline badges to indicate premium features
					</p>
					<Card>
						<CardContent className="pt-6">
							<div className="space-y-4">
								<div className="flex items-center gap-3">
									<span className="text-gray-600 dark:text-gray-400">Small:</span>
									<PremiumBadge size="sm" />
								</div>
								<div className="flex items-center gap-3">
									<span className="text-gray-600 dark:text-gray-400">Medium:</span>
									<PremiumBadge size="md" />
								</div>
								<div className="flex items-center gap-3">
									<span className="text-gray-600 dark:text-gray-400">Large:</span>
									<PremiumBadge size="lg" />
								</div>
							</div>
						</CardContent>
					</Card>
				</div>

				{/* Usage Examples */}
				<div>
					<h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
						Usage Examples
					</h2>
					<div className="space-y-4">
						<Card>
							<CardHeader>
								<CardTitle>In a Marketing Page</CardTitle>
								<CardDescription>Show the main feature banner</CardDescription>
							</CardHeader>
							<CardContent>
								<pre className="bg-gray-100 dark:bg-gray-800 p-4 rounded text-xs overflow-x-auto">
{`<PremiumFeaturesBanner
  onUpgradeClick={() => navigate('/pricing')}
  variant="default"
  animated={true}
/>`}
								</pre>
							</CardContent>
						</Card>

						<Card>
							<CardHeader>
								<CardTitle>When User Tries Premium Feature</CardTitle>
								<CardDescription>Show compact banner blocking the action</CardDescription>
							</CardHeader>
							<CardContent>
								<pre className="bg-gray-100 dark:bg-gray-800 p-4 rounded text-xs overflow-x-auto">
{`{!isPremiumUser && (
  <PremiumFeaturesCompact
    feature="workspace"
    onUpgradeClick={() => showUpgradeModal()}
  />
)}`}
								</pre>
							</CardContent>
						</Card>

						<Card>
							<CardHeader>
								<CardTitle>Badge on Feature List Item</CardTitle>
								<CardDescription>Indicate premium status on features</CardDescription>
							</CardHeader>
							<CardContent>
								<pre className="bg-gray-100 dark:bg-gray-800 p-4 rounded text-xs overflow-x-auto">
{`<div className="flex items-center justify-between">
  <span>Create Workspaces</span>
  <PremiumBadge size="sm" />
</div>`}
								</pre>
							</CardContent>
						</Card>
					</div>
				</div>

				{/* Integration Guide */}
				<Card className="bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800">
					<CardHeader>
						<CardTitle>Integration Guide</CardTitle>
					</CardHeader>
					<CardContent className="space-y-3 text-sm">
						<div>
							<p className="font-semibold text-gray-900 dark:text-white mb-2">1. Import the component:</p>
							<pre className="bg-gray-900 text-white p-3 rounded text-xs">
{`import { 
  PremiumFeaturesBanner, 
  PremiumFeaturesCompact, 
  PremiumBadge 
} from '@/components/common/PremiumFeaturesBanner';`}
							</pre>
						</div>
						<div>
							<p className="font-semibold text-gray-900 dark:text-white mb-2">2. Use in your page/component:</p>
							<pre className="bg-gray-900 text-white p-3 rounded text-xs">
{`const handleUpgrade = () => {
  // Navigate to pricing or show upgrade modal
};

return (
  <PremiumFeaturesBanner 
    onUpgradeClick={handleUpgrade}
    variant="default"
  />
);`}
							</pre>
						</div>
						<div>
							<p className="font-semibold text-gray-900 dark:text-white mb-2">Props:</p>
							<ul className="list-disc pl-5 space-y-1 text-gray-700 dark:text-gray-300">
								<li><code>onUpgradeClick</code> - Callback when upgrade button is clicked</li>
								<li><code>variant</code> - 'default' | 'premium' | 'dark'</li>
								<li><code>animated</code> - true | false (enable/disable entrance animation)</li>
								<li><code>className</code> - Additional CSS classes to apply</li>
							</ul>
						</div>
					</CardContent>
				</Card>
			</div>
		</div>
	);
};

export default PremiumFeaturesDemo;
