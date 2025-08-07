import React, { useState } from 'react';
import { Save, Plus, Trash2, Edit3, Eye, DollarSign, Check, X, Star, Zap } from 'lucide-react';


export const PricingPlans = () => {
	const [activeTab, setActiveTab] = useState('plans');
	const [isEditing, setIsEditing] = useState(null);

	// Available Features
	const [features, setFeatures] = useState([
		{
			id: '1',
			name: 'Secure File Sharing',
			description: 'Share files with end-to-end encryption',
			icon: 'Shield',
			category: 'Security',
			order: 1
		},
		{
			id: '2',
			name: 'Password Protection',
			description: 'Add password protection to shared files',
			icon: 'Lock',
			category: 'Security',
			order: 2
		},
		{
			id: '3',
			name: 'Expiration Dates',
			description: 'Set automatic expiration for shared links',
			icon: 'Clock',
			category: 'Control',
			order: 3
		},
		{
			id: '4',
			name: 'Download Tracking',
			description: 'Track when and who downloads your files',
			icon: 'BarChart3',
			category: 'Analytics',
			order: 4
		},
		{
			id: '5',
			name: 'Custom Branding',
			description: 'Add your logo and branding to sharing pages',
			icon: 'Palette',
			category: 'Branding',
			order: 5
		},
		{
			id: '6',
			name: 'API Access',
			description: 'Integrate with your applications via REST API',
			icon: 'Code',
			category: 'Integration',
			order: 6
		},
		{
			id: '7',
			name: 'Team Management',
			description: 'Manage team members and permissions',
			icon: 'Users',
			category: 'Collaboration',
			order: 7
		},
		{
			id: '8',
			name: 'Advanced Analytics',
			description: 'Detailed reports and usage analytics',
			icon: 'TrendingUp',
			category: 'Analytics',
			order: 8
		},
		{
			id: '9',
			name: 'Priority Support',
			description: '24/7 priority customer support',
			icon: 'Headphones',
			category: 'Support',
			order: 9
		},
		{
			id: '10',
			name: 'Single Sign-On',
			description: 'SSO integration with your identity provider',
			icon: 'Key',
			category: 'Integration',
			order: 10
		},
		{
			id: '11',
			name: 'Audit Logs',
			description: 'Comprehensive audit trail for compliance',
			icon: 'FileText',
			category: 'Compliance',
			order: 11
		},
		{
			id: '12',
			name: 'White Label',
			description: 'Complete white-label solution',
			icon: 'Paintbrush',
			category: 'Branding',
			order: 12
		}
	]);

	// Pricing Plans
	const [plans, setPlans] = useState([
		{
			id: '1',
			name: 'Basic',
			description: 'Perfect for individuals and small projects',
			price: 9,
			billingPeriod: 'monthly',
			currency: 'USD',
			popular: false,
			buttonText: 'Get Started',
			buttonLink: '/signup?plan=basic',
			features: ['1', '2', '3', '4'],
			limitations: {
				storage: '10 GB',
				fileSize: '1 GB',
				transfers: '100/month',
				users: '1 user',
				support: 'Email support'
			},
			order: 1,
			visible: true
		},
		{
			id: '2',
			name: 'Pro',
			description: 'Ideal for professionals and growing businesses',
			price: 29,
			billingPeriod: 'monthly',
			originalPrice: 39,
			currency: 'USD',
			popular: true,
			buttonText: 'Start Free Trial',
			buttonLink: '/signup?plan=pro',
			features: ['1', '2', '3', '4', '5', '6', '8', '9'],
			limitations: {
				storage: '100 GB',
				fileSize: '5 GB',
				transfers: '1,000/month',
				users: '5 users',
				support: 'Priority support'
			},
			order: 2,
			visible: true
		},
		{
			id: '3',
			name: 'Team',
			description: 'Built for teams and organizations',
			price: 99,
			billingPeriod: 'monthly',
			currency: 'USD',
			popular: false,
			buttonText: 'Contact Sales',
			buttonLink: '/contact?plan=team',
			features: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11'],
			limitations: {
				storage: '1 TB',
				fileSize: '25 GB',
				transfers: 'Unlimited',
				users: '25 users',
				support: '24/7 phone support'
			},
			order: 3,
			visible: true
		},
		{
			id: '4',
			name: 'Enterprise',
			description: 'Custom solutions for large organizations',
			price: 0,
			billingPeriod: 'monthly',
			currency: 'USD',
			popular: false,
			buttonText: 'Contact Us',
			buttonLink: '/contact?plan=enterprise',
			features: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'],
			limitations: {
				storage: 'Unlimited',
				fileSize: 'Unlimited',
				transfers: 'Unlimited',
				users: 'Unlimited',
				support: 'Dedicated account manager'
			},
			order: 4,
			visible: true
		}
	]);

	const tabs = [
		{ id: 'plans', name: 'Pricing Plans', icon: DollarSign },
		{ id: 'features', name: 'Features Library', icon: Star },
		{ id: 'preview', name: 'Preview', icon: Eye }
	];

	// Feature Functions
	const addFeature = () => {
		const newFeature = {
			id: Date.now().toString(),
			name: '',
			description: '',
			icon: 'Star',
			category: 'General',
			order: features.length + 1
		};
		setFeatures([...features, newFeature]);
		setIsEditing(newFeature.id);
	};

	const updateFeature = (id, updates ) => {
		setFeatures(features.map(f => f.id === id ? { ...f, ...updates } : f));
	};

	const deleteFeature = (id) => {
		setFeatures(features.filter(f => f.id !== id));
		// Remove feature from all plans
		setPlans(plans.map(plan => ({
			...plan,
			features: plan.features.filter(fId => fId !== id)
		})));
	};

	// Plan Functions
	const addPlan = () => {
		const newPlan = {
			id: Date.now().toString(),
			name: '',
			description: '',
			price: 0,
			billingPeriod: 'monthly',
			currency: 'USD',
			popular: false,
			buttonText: 'Get Started',
			buttonLink: '/signup',
			features: [],
			limitations: {
				storage: '',
				fileSize: '',
				transfers: '',
				users: '',
				support: ''
			},
			order: plans.length + 1,
			visible: true
		};
		setPlans([...plans, newPlan]);
		setIsEditing(newPlan.id);
	};

	const updatePlan = (index, updates) => {
		setPlans(plans.map(p => p.id === index ? { ...p, ...updates } : p));
	};

	const deletePlan = (id) => {
		setPlans(plans.filter(p => p.id !== id));
	};

	const togglePlanVisibility = (id) => {
		setPlans(plans.map(p => p.id === id ? { ...p, visible: !p.visible } : p));
	};

	const toggleFeatureInPlan = (planId, featureId) => {
		setPlans(plans.map(plan => {
			if (plan.id === planId) {
				const hasFeature = plan.features.includes(featureId);
				return {
				...plan,
				features: hasFeature 
					? plan.features.filter(fId => fId !== featureId)
					: [...plan.features, featureId]
				};
			}
			return plan;
		}));
	};

	const renderPlansTab = () => (
		<div className="space-y-6">
			<div className="flex justify-between items-center">
				<h3 className="text-lg font-medium text-gray-900">Pricing Plans</h3>
				<button
					onClick={addPlan}
					className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
				>
					<Plus className="h-4 w-4 mr-2" />
					Add Plan
				</button>
			</div>

			<div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
				{plans.map((plan) => (
					<div key={plan.id} className={`bg-white shadow rounded-lg p-6 border-l-4 ${plan.visible ? 'border-green-400' : 'border-gray-300'}`}>
						<div className="flex justify-between items-start mb-4">
							<div className="flex items-center space-x-3">
								<h4 className="text-lg font-medium text-gray-900">
									{plan.name || 'New Plan'}
								</h4>
								{plan.popular && (
									<span className="px-2 py-1 text-xs font-medium rounded-full bg-yellow-100 text-yellow-800">
										Popular
									</span>
								)}
								<button
									onClick={() => togglePlanVisibility(plan.id)}
									className={`p-1 rounded ${plan.visible ? 'text-green-600 hover:text-green-800' : 'text-gray-400 hover:text-gray-600'}`}
								>
									{plan.visible ? <Eye className="h-4 w-4" /> : <X className="h-4 w-4" />}
								</button>
							</div>
							<div className="flex space-x-2">
								<button
									onClick={() => setIsEditing(isEditing === plan.id ? null : plan.id)}
									className="text-indigo-600 hover:text-indigo-900"
								>
									<Edit3 className="h-4 w-4" />
								</button>
								<button
									onClick={() => deletePlan(plan.id)}
									className="text-red-600 hover:text-red-900"
								>
									<Trash2 className="h-4 w-4" />
								</button>
							</div>
						</div>

						{isEditing === plan.id ? (
							<div className="space-y-4">
								<div className="grid grid-cols-2 gap-4">
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">Plan Name</label>
										<input
											type="text"
											value={plan.name}
											onChange={(e) => updatePlan(plan.id, { name: e.target.value })}
											className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
										/>
									</div>
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">Order</label>
										<input
											type="number"
											value={plan.order}
											onChange={(e) => updatePlan(plan.id, { order: parseInt(e.target.value) })}
											className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
										/>
									</div>
								</div>

								<div>
									<label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
									<textarea
										rows={2}
										value={plan.description}
										onChange={(e) => updatePlan(plan.id, { description: e.target.value })}
										className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
									/>
								</div>

								<div className="grid grid-cols-3 gap-4">
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">Price</label>
										<input
											type="number"
											value={plan.price}
											onChange={(e) => updatePlan(plan.id, { price: parseFloat(e.target.value) })}
											className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
										/>
									</div>
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">Original Price</label>
										<input
											type="number"
											value={plan.originalPrice || ''}
											onChange={(e) => updatePlan(plan.id, { originalPrice: e.target.value ? parseFloat(e.target.value) : undefined })}
											className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
											placeholder="Optional"
										/>
									</div>
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">Currency</label>
										<select
											value={plan.currency}
											onChange={(e) => updatePlan(plan.id, { currency: e.target.value })}
											className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
										>
											<option value="USD">USD</option>
											<option value="EUR">EUR</option>
											<option value="GBP">GBP</option>
										</select>
									</div>
								</div>

								<div className="grid grid-cols-2 gap-4">
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">Billing Period</label>
										<select
											value={plan.billingPeriod}
											onChange={(e) => updatePlan(plan.id, { billingPeriod: e.target.value })}
											className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
										>
											<option value="monthly">Monthly</option>
											<option value="yearly">Yearly</option>
										</select>
									</div>
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">Button Text</label>
										<input
											type="text"
											value={plan.buttonText}
											onChange={(e) => updatePlan(plan.id, { buttonText: e.target.value })}
											className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
										/>
									</div>
								</div>

								<div>
									<label className="block text-sm font-medium text-gray-700 mb-1">Button Link</label>
									<input
										type="text"
										value={plan.buttonLink}
										onChange={(e) => updatePlan(plan.id, { buttonLink: e.target.value })}
										className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
									/>
								</div>

								{/* Limitations */}
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-2">Plan Limitations</label>
									<div className="grid grid-cols-2 gap-3">
										<input
											type="text"
											placeholder="Storage limit"
											value={plan.limitations.storage}
											onChange={(e) => updatePlan(plan.id, { limitations: { ...plan.limitations, storage: e.target.value } })}
											className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
										/>
										<input
											type="text"
											placeholder="File size limit"
											value={plan.limitations.fileSize}
											onChange={(e) => updatePlan(plan.id, { limitations: { ...plan.limitations, fileSize: e.target.value } })}
											className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
										/>
										<input
											type="text"
											placeholder="Transfer limit"
											value={plan.limitations.transfers}
											onChange={(e) => updatePlan(plan.id, { limitations: { ...plan.limitations, transfers: e.target.value } })}
											className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
										/>
										<input
											type="text"
											placeholder="User limit"
											value={plan.limitations.users}
											onChange={(e) => updatePlan(plan.id, { limitations: { ...plan.limitations, users: e.target.value } })}
											className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
										/>
										<input
											type="text"
											placeholder="Support level"
											value={plan.limitations.support}
											onChange={(e) => updatePlan(plan.id, { limitations: { ...plan.limitations, support: e.target.value } })}
											className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm col-span-2"
										/>
									</div>
								</div>

								{/* Feature Selection */}
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-2">Included Features</label>
									<div className="max-h-40 overflow-y-auto border border-gray-200 rounded-md p-3">
										{features.map((feature) => (
											<div key={feature.id} className="flex items-center space-x-2 mb-2">
												<input
													type="checkbox"
													id={`feature-${plan.id}-${feature.id}`}
													checked={plan.features.includes(feature.id)}
													onChange={() => toggleFeatureInPlan(plan.id, feature.id)}
													className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
												/>
													<label htmlFor={`feature-${plan.id}-${feature.id}`} className="text-sm text-gray-700">
													{feature.name}
												</label>
											</div>
										))}
									</div>
								</div>

								<div className="flex items-center space-x-4">
									<div className="flex items-center">
										<input
											type="checkbox"
											id={`popular-${plan.id}`}
											checked={plan.popular}
											onChange={(e) => updatePlan(plan.id, { popular: e.target.checked })}
											className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
										/>
											<label htmlFor={`popular-${plan.id}`} className="ml-2 text-sm text-gray-700">
											Mark as Popular
										</label>
									</div>
									<div className="flex items-center">
										<input
											type="checkbox"
											id={`visible-${plan.id}`}
											checked={plan.visible}
											onChange={(e) => updatePlan(plan.id, { visible: e.target.checked })}
											className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
										/>
											<label htmlFor={`visible-${plan.id}`} className="ml-2 text-sm text-gray-700">
											Visible on Website
										</label>
									</div>
								</div>
							</div>
						) : (
							<div className="space-y-3">
								<p className="text-sm text-gray-600">{plan.description}</p>
								<div className="flex items-baseline space-x-2">
									{plan.originalPrice && (
										<span className="text-lg text-gray-400 line-through">₹{plan.originalPrice}</span>
									)}
								<span className="text-2xl font-bold text-gray-900">
									{plan.price === 0 ? 'Custom' : `$${plan.price}`}
								</span>
									{plan.price > 0 && (
										<span className="text-sm text-gray-500">/{plan.billingPeriod}</span>
									)}
								</div>
								<div className="text-sm text-gray-600">
									<div className="grid grid-cols-2 gap-1">
										<span>Storage: {plan.limitations.storage}</span>
										<span>File Size: {plan.limitations.fileSize}</span>
										<span>Transfers: {plan.limitations.transfers}</span>
										<span>Users: {plan.limitations.users}</span>
									</div>
								</div>
								<div className="text-sm text-gray-500">
									{plan.features.length} features included
								</div>
							</div>
						)}
					</div>
				))}
			</div>
		</div>
	);

	const renderFeaturesTab = () => (
		<div className="space-y-6">
			<div className="flex justify-between items-center">
				<h3 className="text-lg font-medium text-gray-900">Features Library</h3>
				<button
					onClick={addFeature}
					className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
				>
					<Plus className="h-4 w-4 mr-2" />
					Add Feature
				</button>
			</div>

			<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
				{features.map((feature) => (
					<div key={feature.id} className="bg-white shadow rounded-lg p-6">
						<div className="flex justify-between items-start mb-4">
							<div className="flex items-center space-x-3">
								<h4 className="text-md font-medium text-gray-900">
									{feature.name || 'New Feature'}
								</h4>
								<span className="px-2 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-800">
									{feature.category}
								</span>
							</div>
							<div className="flex space-x-2">
								<button
									onClick={() => setIsEditing(isEditing === feature.id ? null : feature.id)}
									className="text-indigo-600 hover:text-indigo-900"
								>
									<Edit3 className="h-4 w-4" />
								</button>
								<button
									onClick={() => deleteFeature(feature.id)}
									className="text-red-600 hover:text-red-900"
								>
									<Trash2 className="h-4 w-4" />
								</button>
							</div>
						</div>

						{isEditing === feature.id ? (
						<div className="space-y-4">
							<div>
								<label className="block text-sm font-medium text-gray-700 mb-1">Feature Name</label>
								<input
									type="text"
									value={feature.name}
									onChange={(e) => updateFeature(feature.id, { name: e.target.value })}
									className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
								/>
							</div>
							<div>
								<label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
								<textarea
									rows={2}
									value={feature.description}
									onChange={(e) => updateFeature(feature.id, { description: e.target.value })}
									className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
								/>
							</div>
							<div className="grid grid-cols-2 gap-4">
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
									<select
										value={feature.category}
										onChange={(e) => updateFeature(feature.id, { category: e.target.value })}
										className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
									>
										<option value="Security">Security</option>
										<option value="Control">Control</option>
										<option value="Analytics">Analytics</option>
										<option value="Branding">Branding</option>
										<option value="Integration">Integration</option>
										<option value="Collaboration">Collaboration</option>
										<option value="Support">Support</option>
										<option value="Compliance">Compliance</option>
										<option value="General">General</option>
									</select>
								</div>
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-1">Icon Name</label>
									<input
										type="text"
										value={feature.icon}
										onChange={(e) => updateFeature(feature.id, { icon: e.target.value })}
										className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
										placeholder="Shield, Lock, Clock, etc."
									/>
								</div>
							</div>
							<div>
								<label className="block text-sm font-medium text-gray-700 mb-1">Display Order</label>
								<input
									type="number"
									value={feature.order}
									onChange={(e) => updateFeature(feature.id, { order: parseInt(e.target.value) })}
									className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
								/>
							</div>
						</div>
						) : (
							<div className="space-y-2">
								<p className="text-sm text-gray-700">{feature.description}</p>
								<div className="flex items-center justify-between text-xs text-gray-500">
									<span>Icon: {feature.icon}</span>
								</div>
							</div>
						)}
					</div>
				))}
			</div>
		</div>
	);

	const renderPreviewTab = () => {
		const visiblePlans = plans.filter(p => p.visible).sort((a, b) => a.order - b.order);
		
		return (
			<div className="space-y-6">
				<div className="text-center">
				<h3 className="text-lg font-medium text-gray-900 mb-2">Pricing Plans Preview</h3>
				<p className="text-sm text-gray-600">This is how your pricing plans will appear on your website</p>
				</div>

				<div className="bg-gray-50 p-8 rounded-lg">
				<div className="text-center mb-12">
					<h2 className="text-4xl font-bold text-gray-900 mb-4">Choose Your Plan</h2>
					<p className="text-xl text-gray-600">
					Select the perfect plan for your file sharing needs
					</p>
				</div>

				<div className={`grid gap-8 ${visiblePlans.length === 1 ? 'grid-cols-1 max-w-md mx-auto' : visiblePlans.length === 2 ? 'grid-cols-1 md:grid-cols-2' : visiblePlans.length === 3 ? 'grid-cols-1 md:grid-cols-3' : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4'}`}>
					{visiblePlans.map((plan) => (
					<div
						key={plan.id}
						className={`bg-white rounded-lg shadow-lg p-8 relative ${
						plan.popular ? 'ring-2 ring-indigo-500 transform scale-105' : ''
						}`}
					>
						{plan.popular && (
						<div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
							<span className="bg-indigo-500 text-white px-4 py-1 rounded-full text-sm font-medium">
							Most Popular
							</span>
						</div>
						)}

						<div className="text-center mb-8">
						<h3 className="text-2xl font-bold text-gray-900 mb-2">{plan.name}</h3>
						<p className="text-gray-600 mb-4">{plan.description}</p>
						
						<div className="mb-4">
							{plan.originalPrice && (
							<span className="text-lg text-gray-400 line-through mr-2">
								${plan.originalPrice}
							</span>
							)}
							<span className="text-4xl font-bold text-gray-900">
							{plan.price === 0 ? 'Custom' : `$${plan.price}`}
							</span>
							{plan.price > 0 && (
							<span className="text-gray-600">/{plan.billingPeriod}</span>
							)}
						</div>

						<button
							className={`w-full py-3 px-6 rounded-lg font-medium transition-colors ${
							plan.popular
								? 'bg-indigo-600 text-white hover:bg-indigo-700'
								: 'bg-gray-100 text-gray-900 hover:bg-gray-200'
							}`}
							disabled
						>
							{plan.buttonText}
						</button>
						</div>

						<div className="space-y-4 mb-8">
						<div className="text-sm text-gray-600">
							<div className="flex justify-between py-1">
							<span>Storage:</span>
							<span className="font-medium">{plan.limitations.storage}</span>
							</div>
							<div className="flex justify-between py-1">
							<span>File Size:</span>
							<span className="font-medium">{plan.limitations.fileSize}</span>
							</div>
							<div className="flex justify-between py-1">
							<span>Transfers:</span>
							<span className="font-medium">{plan.limitations.transfers}</span>
							</div>
							<div className="flex justify-between py-1">
							<span>Users:</span>
							<span className="font-medium">{plan.limitations.users}</span>
							</div>
							<div className="flex justify-between py-1">
							<span>Support:</span>
							<span className="font-medium">{plan.limitations.support}</span>
							</div>
						</div>
						</div>

						<div className="space-y-3">
						<h4 className="font-medium text-gray-900">Features included:</h4>
						{plan.features.map((featureId) => {
							const feature = features.find(f => f.id === featureId);
							if (!feature) return null;
							return (
							<div key={featureId} className="flex items-center space-x-3">
								<Check className="h-5 w-5 text-green-500 flex-shrink-0" />
								<span className="text-sm text-gray-700">{feature.name}</span>
							</div>
							);
						})}
						</div>
					</div>
					))}
				</div>
				</div>
			</div>
		);
	};

	return (
		<div className="space-y-6">
			<div className="flex items-center justify-between">
				<h1 className="text-2xl font-semibold text-gray-900">Pricing Plans Management</h1>
				<div className="flex space-x-3">
					<button className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50">
						<Eye className="h-4 w-4 mr-2" />
						View Live Pricing
					</button>
					<button className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700">
						<Save className="h-4 w-4 mr-2" />
						Save All Changes
					</button>
				</div>
			</div>

			{/* Tab Navigation */}
			<div className="bg-white shadow rounded-lg">
				<div className="border-b border-gray-200">
					<nav className="-mb-px flex space-x-8 px-6" aria-label="Tabs">
						{tabs.map((tab) => {
							const Icon = tab.icon;
							return (
								<button
									key={tab.id}
									onClick={() => setActiveTab(tab.id)}
									className={`${
										activeTab === tab.id
										? 'border-indigo-500 text-indigo-600'
										: 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
									} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center`}
								>
									<Icon className="h-4 w-4 mr-2" />
									{tab.name}
								</button>
							);
						})}
					</nav>
				</div>

				<div className="p-6">
					{activeTab === 'plans' && renderPlansTab()}
					{activeTab === 'features' && renderFeaturesTab()}
					{activeTab === 'preview' && renderPreviewTab()}
				</div>
			</div>
		</div>
	);
};