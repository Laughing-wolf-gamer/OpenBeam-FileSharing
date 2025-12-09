import React, { useState, useEffect } from 'react';
import * as LucidIcons from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchPlans, createPlan, updatePlan as updatePlanThunk, deletePlan as deletePlanThunk, setPlanVisibility, setPlanLimitationsApi, setPlanFeaturesApi, fetchPaymentFeatures, upsertPaymentFeatures } from '../store-slice/pricing-slice';

export const PricingPlans = () => {
	const [activeTab, setActiveTab] = useState('plans');
	const [editingId, setEditingId] = useState(null);

	// Available Features (local list; can be synced with library)
	const [features, setFeatures] = useState([
		{
			_id: '1',
			name: 'Secure File Sharing',
			description: 'Share files with end-to-end encryption',
			icon: 'Shield',
			category: 'Security',
			order: 1
		},
		{
			_id: '2',
			name: 'Password Protection',
			description: 'Add password protection to shared files',
			icon: 'Lock',
			category: 'Security',
			order: 2
		},
		{
			_id: '3',
			name: 'Expiration Dates',
			description: 'Set automatic expiration for shared links',
			icon: 'Clock',
			category: 'Control',
			order: 3
		},
		{
			_id: '4',
			name: 'Download Tracking',
			description: 'Track when and who downloads your files',
			icon: 'BarChart3',
			category: 'Analytics',
			order: 4
		},
		{
			_id: '5',
			name: 'Custom Branding',
			description: 'Add your logo and branding to sharing pages',
			icon: 'Palette',
			category: 'Branding',
			order: 5
		},
		{
			_id: '6',
			name: 'API Access',
			description: 'Integrate with your applications via REST API',
			icon: 'Code',
			category: 'Integration',
			order: 6
		},
		{
			_id: '7',
			name: 'Team Management',
			description: 'Manage team members and permissions',
			icon: 'Users',
			category: 'Collaboration',
			order: 7
		},
		{
			_id: '8',
			name: 'Advanced Analytics',
			description: 'Detailed reports and usage analytics',
			icon: 'TrendingUp',
			category: 'Analytics',
			order: 8
		},
		{
			_id: '9',
			name: 'Priority Support',
			description: '24/7 priority customer support',
			icon: 'Headphones',
			category: 'Support',
			order: 9
		},
		{
			_id: '10',
			name: 'Single Sign-On',
			description: 'SSO integration with your identity provider',
			icon: 'Key',
			category: 'Integration',
			order: 10
		},
		{
			_id: '11',
			name: 'Audit Logs',
			description: 'Comprehensive audit trail for compliance',
			icon: 'FileText',
			category: 'Compliance',
			order: 11
		},
		{
			_id: '12',
			name: 'White Label',
			description: 'Complete white-label solution',
			icon: 'Paintbrush',
			category: 'Branding',
			order: 12
		}
	]);

	// Default limitations library (for new plans and global defaults)
	const [limitationsLib, setLimitationsLib] = useState({
		storage: '10 GB',
		fileSize: '1 GB',
		transfers: '50/month',
		users: '1 user',
		support: 'Email support'
	});

	// Pricing Plans
	const [plans, setPlans] = useState([]);

	const tabs = [
		{ _id: 'plans', name: 'Pricing Plans', icon: 'IndianRupee' },
		{ _id: 'features-library', name: 'Features Library', icon: 'ListChecks' },
		{ _id: 'limitations-library', name: 'Limitations Library', icon: 'SlidersHorizontal' },
		{ _id: 'preview', name: 'Preview', icon: 'Eye' },
	];

	const dispatch = useDispatch();
	const { plans: serverPlans, library } = useSelector(s => s.pricing);

	useEffect(() => {
		dispatch(fetchPlans());
		dispatch(fetchPaymentFeatures()); // load global library (features + default limitations)
	}, [dispatch]);

	useEffect(() => {
		if (serverPlans) setPlans(serverPlans);
	}, [serverPlans]);

	useEffect(() => {
		// If backend library is present, hydrate local editors
		if (library?.features && Array.isArray(library.features) && library.features.length > 0) {
			// Expecting array of strings or objects; normalize to objects
			const normalized = library.features.map((f, idx) =>
				typeof f === 'string'
					? { _id: String(idx + 1), name: f, description: '', icon: 'Check', category: 'General', order: idx + 1 }
					: f
			);
			setFeatures(normalized);
		}
		if (library?.limitations && typeof library.limitations === 'object') {
			setLimitationsLib({ ...limitationsLib, ...library.limitations });
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [library]);

	// Save global library to backend
	const saveFeaturesLibrary = () => {
		const payloadFeatures = features.map(f => f.name?.trim()).filter(Boolean);
		dispatch(upsertPaymentFeatures({ features: payloadFeatures, limitations: limitationsLib }));
	};

	const saveLimitationsLibrary = () => {
		dispatch(upsertPaymentFeatures({ limitations: limitationsLib, features: features.map(f => f.name?.trim()).filter(Boolean) }));
	};

	// Replace these handlers
	const savePricingPlan = () => {
		if (!editingId) return;

		// Find the plan being edited
		const plan = plans.find(p => p._id === editingId);
		if (!plan) return;

		// Build payload with only allowed fields
		const payload = {
			name: plan.name,
			description: plan.description,
			price: plan.price,
			billingPeriod: plan.billingPeriod,
			originalPrice: plan.originalPrice,
			popular: !!plan.popular,
			buttonText: plan.buttonText,
			buttonLink: plan.buttonLink,
			features: Array.isArray(plan.features) ? plan.features : [],
			limitations: plan.limitations,
			priceType: plan.priceType ?? 'recurring',
			priceId: plan.priceId,
			priceLink: plan.priceLink,
			visible: !!plan.visible,
			order: plan.order ?? 1
		};

		// If this plan exists on the server (_id looks like a Mongo ObjectId), update; else create
		const isPersisted = typeof plan._id === 'string' && plan._id.length === 24;
		if (isPersisted) {
			dispatch(updatePlanThunk({ id: plan._id, updates: payload }));
		} else {
			dispatch(createPlan(payload));
		}

		// Exit edit mode after save
		setEditingId(null);
	};
	const deletePlan = (id) => {
		dispatch(deletePlanThunk(id));
	};

	const togglePlanVisibility = (id, currentVisible) => {
		dispatch(setPlanVisibility({ id, visible: !currentVisible }));
	};

	// Feature Functions (local)
	const addFeature = () => {
		const newFeature = {
			_id: Date.now().toString(),
			name: '',
			description: '',
			icon: 'Star',
			category: 'General',
			order: features.length + 1
		};
		setFeatures([...features, newFeature]);
		setEditingId(newFeature._id);
	};
	const updateFeature = (_id, updates) => {
		setFeatures(features.map(f => f._id === _id ? { ...f, ...updates } : f));
	};
	const deleteFeature = (_id) => {
		setFeatures(features.filter(f => f._id !== _id));
		// Remove feature from all plans locally
		setPlans(plans.map(plan => ({
			...plan,
			features: (plan.features || []).filter(fId => fId !== _id)
		})));
	};

	// Plan Functions
	const addPlanLegacy = () => {
		const newPlan = {
			_id: Date.now().toString(),
			name: '',
			description: '',
			price: 0,
			billingPeriod: 'monthly',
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
		setEditingId(newPlan._id);
	};

	const updatePlanLegacy = (index, updates) => {
		setPlans(plans.map(p => p._id === index ? { ...p, ...updates } : p));
	};

	const deletePlanLegacy = (_id) => {
		if(window.confirm("Are you sure you want to delete this plan?")){
			// If plan exists on server, delete there too
			if(typeof _id === 'string' && _id.length === 24){
				deletePlan(_id);
			}
			setPlans(plans.filter(p => p._id !== _id));
		}
	};

	const togglePlanVisibilityLegacy = (_id) => {
		togglePlanVisibility(_id, plans.find(p => p._id === _id)?.visible);
		setPlans(plans.map(p => p._id === _id ? { ...p, visible: !p.visible } : p));
	};

	const toggleFeatureInPlan = (planId, featureId) => {
		setPlans(plans.map(plan => {
			if (plan._id === planId) {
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
	useEffect(()=>{
		if(serverPlans){
			setPlans(serverPlans);
		}
	},[serverPlans])

	// Persist only features for a single plan
	const savePlanFeatures = (planId) => {
		const plan = plans.find(p => p._id === planId);
		if (!plan) return;
		const featuresPayload = Array.isArray(plan.features) ? plan.features : [];
		dispatch(setPlanFeaturesApi({ id: planId, features: featuresPayload }));
	};

	// Persist only limitations for a single plan
	const savePlanLimitations = (planId) => {
		const plan = plans.find(p => p._id === planId);
		if (!plan) return;
		dispatch(setPlanLimitationsApi({ id: planId, limitations: plan.limitations || {
			storage: '10 GB',
			fileSize: '1 GB',
			transfers: '50/month',
			users: '1 user',
			support: 'Email support'
		}}));
	};

	const renderPlansTab = () => (
		<div className="space-y-6">
			<div className="flex justify-between items-center">
				<h3 className="text-lg font-medium text-gray-900">Pricing Plans</h3>
				<button
					onClick={addPlanLegacy}
					className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
				>
					<LucidIcons.Plus className="h-4 w-4 mr-2" />
					Add Plan
				</button>
			</div>

			<div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
				{plans.map((plan) => (
					<div key={plan._id} className={`bg-white shadow rounded-lg p-6 border-l-4 ${plan.visible ? 'border-green-400' : 'border-gray-300'}`}>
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
									onClick={() => togglePlanVisibilityLegacy(plan._id, plan.visible)}
									className={`p-1 rounded ${plan.visible ? 'text-green-600 hover:text-green-800' : 'text-gray-400 hover:text-gray-600'}`}
								>
									{plan.visible ? <LucidIcons.Eye className="h-4 w-4" /> : <LucidIcons.X className="h-4 w-4" />}
								</button>
							</div>
							<div className="flex space-x-2">
								<button
									onClick={() => setEditingId(editingId === plan._id ? null : plan._id)}
									className="text-indigo-600 hover:text-indigo-900"
								>
									<LucidIcons.Edit3 className="h-4 w-4" />
								</button>
								<button
									onClick={() => deletePlanLegacy(plan._id)}
									className="text-red-600 hover:text-red-900"
								>
									<LucidIcons.Trash2 className="h-4 w-4" />
								</button>
							</div>
						</div>

						{editingId === plan._id ? (
							<div className="space-y-4">
								{/* Order */}
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-1">Order</label>
									<input
										type="number"
										value={plan.order ?? 1}
										onChange={(e) => updatePlanLegacy(plan._id, { order: parseInt(e.target.value || '1', 10) })}
										className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
									/>
								</div>

								<div>
									<label className="block text-sm font-medium text-gray-700 mb-1">Plan Name</label>
									<input
										type="text"
										value={plan.name}
										onChange={(e) => updatePlanLegacy(plan._id, { name: e.target.value })}
										className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
									/>
								</div>
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
									<textarea
										rows={2}
										value={plan.description}
										onChange={(e) => updatePlanLegacy(plan._id, { description: e.target.value })}
										className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
									/>
								</div>


								<div className="grid grid-cols-3 gap-4">
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">Price</label>
										<input
											type="number"
											value={plan.price}
											onChange={(e) => updatePlanLegacy(plan._id, { price: parseFloat(e.target.value) })}
											className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
										/>
									</div>
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">Original Price</label>
										<input
											type="number"
											value={plan.originalPrice ?? 0}
											onChange={(e) => updatePlanLegacy(plan._id, { originalPrice: parseFloat(e.target.value) })}
											className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
										/>
									</div>
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">Billing Period</label>
										<select
											value={plan.billingPeriod}
											onChange={(e) => updatePlanLegacy(plan._id, { billingPeriod: e.target.value })}
											className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
										>
											<option value="monthly">Monthly</option>
											<option value="yearly">Yearly</option>
										</select>
									</div>
								</div>

								<div className="grid grid-cols-3 gap-4">
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">Price Type</label>
										<select
											value={plan.priceType ?? 'recurring'}
											onChange={(e) => updatePlanLegacy(plan._id, { priceType: e.target.value })}
											className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
										>
											<option value="recurring">Recurring</option>
											<option value="one-time">One-time</option>
										</select>
									</div>
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">Stripe Price ID</label>
										<input
											type="text"
											value={plan.priceId || ''}
											onChange={(e) => updatePlanLegacy(plan._id, { priceId: e.target.value })}
											className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
											placeholder="price_xxx"
										/>
									</div>
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">Checkout Link</label>
										<input
											type="text"
											value={plan.priceLink || ''}
											onChange={(e) => updatePlanLegacy(plan._id, { priceLink: e.target.value })}
											className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
											placeholder="https://buy.stripe.com/..."
										/>
									</div>
								</div>

								<div className="grid grid-cols-2 gap-4">
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">Button Text</label>
										<input
											type="text"
											value={plan.buttonText}
											onChange={(e) => updatePlanLegacy(plan._id, { buttonText: e.target.value })}
											className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
										/>
									</div>
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">Button Link</label>
										<input
											type="text"
											value={plan.buttonLink}
											onChange={(e) => updatePlanLegacy(plan._id, { buttonLink: e.target.value })}
											className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
										/>
									</div>
								</div>
								<div className="flex items-center space-x-4">
									<div className="flex items-center">
										<input
											type="checkbox"
											id={`popular-${plan._id}`}
											checked={plan.popular}
											onChange={(e) => updatePlanLegacy(plan._id, { popular: e.target.checked })}
											className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
										/>
										<label htmlFor={`popular-${plan._id}`} className="ml-2 text-sm text-gray-700">
											Mark as Popular
										</label>
									</div>
									<div className="flex items-center">
										<input
											type="checkbox"
											id={`visible-${plan._id}`}
											checked={plan.visible}
											onChange={(e) => updatePlanLegacy(plan._id, { visible: e.target.checked })}
											className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
										/>
										<label htmlFor={`visible-${plan._id}`} className="ml-2 text-sm text-gray-700">
											Visible on Website
										</label>
									</div>
								</div>

								{/* Limitations */}
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-2">Plan Limitations</label>
									<div className="grid grid-cols-2 gap-3">
										<input
											type="text"
											placeholder="Storage"
											value={plan.limitations?.storage ?? ''}
											onChange={(e) => updatePlanLegacy(plan._id, { limitations: { ...plan.limitations, storage: e.target.value } })}
											className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
										/>
										<input
											type="text"
											placeholder="File size"
											value={plan.limitations?.fileSize ?? ''}
											onChange={(e) => updatePlanLegacy(plan._id, { limitations: { ...plan.limitations, fileSize: e.target.value } })}
											className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
										/>
										<input
											type="text"
											placeholder="Transfers"
											value={plan.limitations?.transfers ?? ''}
											onChange={(e) => updatePlanLegacy(plan._id, { limitations: { ...plan.limitations, transfers: e.target.value } })}
											className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
										/>
										<input
											type="text"
											placeholder="Users"
											value={plan.limitations?.users ?? ''}
											onChange={(e) => updatePlanLegacy(plan._id, { limitations: { ...plan.limitations, users: e.target.value } })}
											className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
										/>
										<input
											type="text"
											placeholder="Support"
											value={plan.limitations?.support ?? ''}
											onChange={(e) => updatePlanLegacy(plan._id, { limitations: { ...plan.limitations, support: e.target.value } })}
											className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm col-span-2"
										/>
									</div>
								</div>

								{/* Features checklist */}
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-2">Included Features</label>
									<div className="max-h-40 overflow-y-auto border border-gray-200 rounded-md p-3">
										{features.map((feature) => (
											<div key={feature._id} className="flex items-center space-x-2 mb-2">
												<input
													type="checkbox"
													id={`feature-${plan._id}-${feature._id}`}
													checked={Array.isArray(plan.features) && plan.features.includes(feature._id)}
													onChange={() => toggleFeatureInPlan(plan._id, feature._id)}
													className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
												/>
												<label htmlFor={`feature-${plan._id}-${feature._id}`} className="text-sm text-gray-700">
													{feature.name}
												</label>
											</div>
										))}
									</div>
								</div>

								{/* Save */}
								<div className="w-full flex gap-3">
									<button
										onClick={savePricingPlan}
										className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700"
									>
										<LucidIcons.Check className="h-4 w-4 mr-2" />
										Save Changes (All Fields)
									</button>
									<button
										onClick={() => savePlanFeatures(editingId)}
										className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
									>
										<LucidIcons.ListChecks className="h-4 w-4 mr-2" />
										Save Features Only
									</button>
									<button
										onClick={() => savePlanLimitations(editingId)}
										className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
									>
										<LucidIcons.SlidersHorizontal className="h-4 w-4 mr-2" />
										Save Limitations Only
									</button>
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
									{plan.price === 0 ? 'Custom' : `₹${plan.price}`}
								</span>
									{plan.price > 0 && (
										<span className="text-sm text-gray-500">/{plan.billingPeriod}</span>
									)}
								</div>
							</div>
						)}
					</div>
				))}
			</div>
		</div>
	);

	// Features Library Tab
	const renderFeaturesLibraryTab = () => (
		<div className="space-y-6">
			<div className="flex justify-between items-center">
				<h3 className="text-lg font-medium text-gray-900">Features Library</h3>
				<div className="flex gap-3">
					<button
						onClick={addFeature}
						className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
					>
						<LucidIcons.Plus className="h-4 w-4 mr-2" />
						Add Feature
					</button>
					<button
						onClick={saveFeaturesLibrary}
						className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700"
					>
						<LucidIcons.Save className="h-4 w-4 mr-2" />
						Save Library
					</button>
				</div>
			</div>

			<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
				{features.map((f) => {
					const Icon = LucidIcons[f.icon] || LucidIcons.Check;
					const isEditing = editingId === f._id;
					return (
						<div key={f._id} className="bg-white shadow rounded-lg p-4">
							<div className="flex justify-between items-start">
								<div className="flex items-center gap-2">
									<Icon className="h-5 w-5 text-indigo-600" />
									<span className="text-sm text-gray-500">Order: {f.order}</span>
								</div>
								<div className="flex gap-2">
									<button
										onClick={() => setEditingId(isEditing ? null : f._id)}
										className="text-indigo-600 hover:text-indigo-900"
									>
										<LucidIcons.Edit3 className="h-4 w-4" />
									</button>
									<button
										onClick={() => deleteFeature(f._id)}
										className="text-red-600 hover:text-red-900"
									>
										<LucidIcons.Trash2 className="h-4 w-4" />
									</button>
								</div>
							</div>

							{isEditing ? (
								<div className="mt-4 space-y-3">
									<div className="grid grid-cols-2 gap-3">
										<div>
											<label className="block text-xs font-medium text-gray-700 mb-1">Name</label>
											<input
												type="text"
												value={f.name}
												onChange={(e) => updateFeature(f._id, { name: e.target.value })}
												className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
											/>
										</div>
										<div>
											<label className="block text-xs font-medium text-gray-700 mb-1">Category</label>
											<input
												type="text"
												value={f.category}
												onChange={(e) => updateFeature(f._id, { category: e.target.value })}
												className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
											/>
										</div>
									</div>
									<div>
										<label className="block text-xs font-medium text-gray-700 mb-1">Description</label>
										<textarea
											rows={2}
											value={f.description}
											onChange={(e) => updateFeature(f._id, { description: e.target.value })}
											className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
										/>
									</div>
									<div className="grid grid-cols-2 gap-3">
										<div>
											<label className="block text-xs font-medium text-gray-700 mb-1">Icon</label>
											<select
												value={f.icon}
												onChange={(e) => updateFeature(f._id, { icon: e.target.value })}
												className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
											>
												{Object.keys(LucidIcons).slice(0, 50).map((key) => (
													<option key={key} value={key}>{key}</option>
												))}
											</select>
										</div>
										<div>
											<label className="block text-xs font-medium text-gray-700 mb-1">Order</label>
											<input
												type="number"
												value={f.order}
												onChange={(e) => updateFeature(f._id, { order: parseInt(e.target.value || '1', 10) })}
												className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
											/>
										</div>
									</div>
								</div>
							) : (
								<div className="mt-3 text-sm text-gray-600">{f.description || 'No description'}</div>
							)}
						</div>
					);
				})}
			</div>
		</div>
	);

	// Limitations Library Tab
	const renderLimitationsLibraryTab = () => (
		<div className="space-y-6">
			<div className="flex justify-between items-center">
				<h3 className="text-lg font-medium text-gray-900">Limitations Library</h3>
				<button
					onClick={saveLimitationsLibrary}
					className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700"
				>
					<LucidIcons.Save className="h-4 w-4 mr-2" />
					Save Library
				</button>
			</div>

			<div className="bg-white shadow rounded-lg p-6">
				<div className="grid grid-cols-2 gap-3">
					<input
						type="text"
						placeholder="Storage"
						value={limitationsLib.storage}
						onChange={(e) => setLimitationsLib({ ...limitationsLib, storage: e.target.value })}
						className="px-3 py-2 border border-gray-300 rounded-md text-sm"
					/>
					<input
						type="text"
						placeholder="File size"
						value={limitationsLib.fileSize}
						onChange={(e) => setLimitationsLib({ ...limitationsLib, fileSize: e.target.value })}
						className="px-3 py-2 border border-gray-300 rounded-md text-sm"
					/>
					<input
						type="text"
						placeholder="Transfers"
						value={limitationsLib.transfers}
						onChange={(e) => setLimitationsLib({ ...limitationsLib, transfers: e.target.value })}
						className="px-3 py-2 border border-gray-300 rounded-md text-sm"
					/>
					<input
						type="text"
						placeholder="Users"
						value={limitationsLib.users}
						onChange={(e) => setLimitationsLib({ ...limitationsLib, users: e.target.value })}
						className="px-3 py-2 border border-gray-300 rounded-md text-sm"
					/>
					<input
						type="text"
						placeholder="Support"
						value={limitationsLib.support}
						onChange={(e) => setLimitationsLib({ ...limitationsLib, support: e.target.value })}
						className="px-3 py-2 border border-gray-300 rounded-md text-sm col-span-2"
					/>
				</div>
				<p className="text-xs text-gray-500 mt-3">
					These defaults can be injected into new plans, and saved as global defaults for public pricing.
				</p>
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
							key={plan._id}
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
										{plan.price === 0 ? 'Custom' : `₹${plan.price}`}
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
								const feature = features.find(f => f._id === featureId);
								if (!feature) return null;
								return (
								<div key={featureId} className="flex items-center space-x-3">
									<LucidIcons.Check className="h-5 w-5 text-green-500 flex-shrink-0" />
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
						<LucidIcons.Eye className="h-4 w-4 mr-2" />
						View Live Pricing
					</button>
					<button className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700">
						<LucidIcons.Save className="h-4 w-4 mr-2" />
						Save All Changes
					</button>
				</div>
			</div>

			{/* Tab Navigation */}
			<div className="bg-white shadow rounded-lg">
				<div className="border-b border-gray-200">
					<nav className="-mb-px flex space-x-8 px-6" aria-label="Tabs">
						{tabs.map((tab) => {
							const IconComp = LucidIcons[tab.icon];
							return (
								<button
									key={tab._id}
									onClick={() => setActiveTab(tab._id)}
									className={`${
										activeTab === tab._id
										? 'border-indigo-500 text-indigo-600'
										: 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
									} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center`}
								>
									{
										IconComp ? <IconComp className="h-5 w-5 mr-2" /> : null
									}
									{tab.name}
								</button>
							);
						})}
					</nav>
				</div>

				<div className="p-6">
					{activeTab === 'plans' && renderPlansTab()}
					{activeTab === 'features-library' && renderFeaturesLibraryTab()}
					{activeTab === 'limitations-library' && renderLimitationsLibraryTab()}
					{activeTab === 'preview' && renderPreviewTab()}
				</div>
			</div>
		</div>
	);
};