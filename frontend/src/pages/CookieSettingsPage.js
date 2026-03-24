import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
	Cookie, 
	Shield, 
	Settings, 
	FileText,
	ExternalLink,
	ChevronRight,
	Info,
	CheckCircle,
	XCircle,
	Save,
	RotateCcw,
	HelpCircle, 
	Database,
	Share2, 
	ShieldCheck, 
	Clock, 
	AlertTriangle, 
	Scale, 
	Handshake, 
	UserCheck, 
	FolderOpen, 
	Ban, 
	ShieldX,
	UserCircle,
	CreditCard,
	FolderUp,
	Bell,
	ChartNoAxesColumn
} from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { useData } from '../contexts/DataContext';
import LoadingSpinner from '../components/overlays/LoadingSpinner';
import SEOManager from '../hooks/SEOManager';
import { CLIENT_URL } from '../config';

export const CookieSettingsPage = () => {
	const{
		isLoading,
		cookiePolicy:cookieData,
		seoSettings,

		saving,
		consent,
		version,
		preferences,
		withdrawProcessing,
		lastSaved,
		loadCookieConcents,
		saveCookieSettings,
	} = useData();
	const dispatch = useDispatch();


	const [cookiePolicy, setCookiePolicy] = useState(null);
	const [activeSection, setActiveSection] = useState('');
	// preferences keyed by category name (matches backend expectation)
	const [cookieSettings, setCookieSettings] = useState({});
	const [hasChanges, setHasChanges] = useState(false);
	const [saveStatus, setSaveStatus] = useState('idle');
	useEffect(() => {
		if(cookieData){
			setCookiePolicy(cookieData);
			// Initialize defaults by category name while waiting for stored consent
			const defaults = {};
			cookieData.categories.forEach(c => { defaults[c.name] = c.enabled; });
			setCookieSettings(defaults);
			setActiveSection('overview');
		}
	}, [cookieData]);

	// Load previously saved consent preferences via redux
	useEffect(()=>{
		if(cookiePolicy){
			if(consent){
				const prefs = preferences || {};
				if(Object.keys(prefs).length){
					const merged = { ...cookieSettings };
					cookiePolicy.categories.forEach(cat => {
						if(Object.prototype.hasOwnProperty.call(prefs, cat.name)){
							merged[cat.name] = !!prefs[cat.name];
						}else if(!Object.prototype.hasOwnProperty.call(merged, cat.name)){
							merged[cat.name] = cat.enabled;
						}
					});
					setCookieSettings(merged);
					setHasChanges(false);
				}
			}
		}
	},[cookiePolicy,consent,preferences]);

	const getIcon = (iconName) => {
		const icons = {
			Database,
			Settings,
			Share2,
			ShieldCheck,
			Clock,
			CheckCircle,
			FileText,
			Scale,
			Shield,
			AlertTriangle,
			Handshake,
			UserCheck,
			FolderOpen,
			Ban,
			ShieldX,
			HelpCircle,
			FolderUp,
			Bell,
			UserCircle,
			CreditCard,
			ChartNoAxesColumn
		};
		return icons[iconName] || Cookie;
	};

	const scrollToSection = (sectionId) => {
		setActiveSection(sectionId);
		const element = document.getElementById(sectionId);
		if (element) {
			element.scrollIntoView({ behavior: 'smooth' });
		}
	};

	const toggleCookieCategory = (categoryIdOrName) => {
		// Accept either id or name; map to name
		const category = cookiePolicy?.categories.find(c => c._id === categoryIdOrName || c.name === categoryIdOrName);
		if (category?.required) return;
		const key = category.name;
		setCookieSettings(prev => {
			const next = { ...prev, [key]: !prev[key] };
			setHasChanges(true);
			return next;
		});
	};

	const acceptAllCookies = () => {
		if (!cookiePolicy) return;
		const allEnabled = {};
		cookiePolicy.categories.forEach(category => { allEnabled[category.name] = true; });
		setCookieSettings(allEnabled);
		setHasChanges(true);
	};

	const rejectAllCookies = () => {
		if (!cookiePolicy) return;
		const onlyRequired = {};
		cookiePolicy.categories.forEach(category => { onlyRequired[category.name] = category.required; });
		setCookieSettings(onlyRequired);
		setHasChanges(true);
	};

	const resetToDefaults = () => {
		if (!cookiePolicy) return;
		const defaults = {};
		cookiePolicy.categories.forEach(category => { defaults[category.name] = category.enabled; });
		setCookieSettings(defaults);
		setHasChanges(false);
	};

	const saveSettings = async () => {
		if(!cookiePolicy) return;
		// setSaving(true);
		setSaveStatus('idle');
		try {
			await saveCookieSettings(cookieSettings, cookiePolicy.version);
		} catch (e){
			setSaveStatus('error');
			setTimeout(()=> setSaveStatus('idle'),5000);
		}
	};

	if (isLoading) {
		return<LoadingSpinner/>
	}

	if (!cookiePolicy) {
		return (
			<div className="py-12 px-4 sm:px-6 lg:px-8 bg-gray-50 dark:bg-gray-900 w-full min-h-screen">
				<h1 className="text-3xl font-bold text-gray-900 dark:text-white">Cookie Settings Not Available</h1>
				<h3 className="mt-4 text-xl text-gray-600 dark:text-gray-300">
					We're unable to load the cookie settings at this time. Please try again later.
				</h3>
			</div>
		);
	}
	return (
		<div className='bg-gray-50 dark:bg-gray-900 w-full min-h-screen'>
			<div className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
				<SEOManager
					title={seoSettings?.CookiesPageSeo?.title || "Cookies Policy – Openbeam"}
					description={
						seoSettings?.CookiesPageSeo?.description ||
						"Learn how Openbeam uses cookies and similar technologies to enhance your browsing experience, analyze performance, and provide secure file sharing. Review our cookies policy for details on managing your preferences."
					}

					keywords={
						seoSettings?.CookiesPageSeo?.keywords ||
						"cookies policy, Openbeam cookies, website cookies, privacy policy, file sharing security, cookie preferences"
					}
					canonical={
						seoSettings?.CookiesPageSeo?.canonical ||
						`${CLIENT_URL}/cookies`
					}
				/>
				<div className="mb-6 text-xs text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md p-3">
					This site uses an anonymous random identifier stored in your browser storage (not your IP address) to remember your cookie preferences.
				</div>
				<div className="text-center mb-12">
					<motion.h1
						initial={{ opacity: 0, y: 20 }}
						animate={{ opacity: 1, y: 0 }}
						className="text-4xl font-bold text-gray-900 dark:text-white sm:text-5xl"
					>
						Cookie Settings
					</motion.h1>
					<motion.div
						initial={{ opacity: 0, y: 20 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ delay: 0.1 }}
						className="mt-4 space-y-2"
					>
						<p className="text-xl text-gray-600 dark:text-gray-300">
							Manage your cookie preferences and privacy settings
						</p>
						<div className="flex items-center justify-center space-x-4 text-sm text-gray-500 dark:text-gray-400">
							<span>Version {cookiePolicy.version}</span>
							<span>•</span>
							<span>Effective: {new Date(cookiePolicy.effectiveDate).toLocaleDateString()}</span>
							<span>•</span>
							<span>Last Updated: {new Date(cookiePolicy.lastUpdated).toLocaleDateString()}</span>
						</div>
					</motion.div>
				</div>

				{/* Save Status Messages */}
				{saveStatus === 'success' && (
					<motion.div
						initial={{ opacity: 0, y: -20 }}
						animate={{ opacity: 1, y: 0 }}
						className="mb-6 max-w-4xl mx-auto"
					>
						<div className="p-4 bg-success-50 dark:bg-success-900/20 border border-success-200 dark:border-success-800 rounded-lg flex items-center">
							<CheckCircle className="h-5 w-5 text-success-600 mr-2" />
							<p className="text-success-800 dark:text-success-200">
								Your cookie preferences have been saved successfully.
							</p>
						</div>
					</motion.div>
				)}

				{saveStatus === 'error' && (
					<motion.div
						initial={{ opacity: 0, y: -20 }}
						animate={{ opacity: 1, y: 0 }}
						className="mb-6 max-w-4xl mx-auto"
					>
						<div className="p-4 bg-error-50 dark:bg-error-900/20 border border-error-200 dark:border-error-800 rounded-lg flex items-center">
							<XCircle className="h-5 w-5 text-error-600 mr-2" />
							<p className="text-error-800 dark:text-error-200">
								Failed to save your cookie preferences. Please try again.
							</p>
						</div>
					</motion.div>
				)}

				<div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
					{/* Table of Contents */}
					<div className="lg:col-span-1">
						<div className="sticky top-8">
							<Card>
								<CardHeader>
									<CardTitle className="text-lg">Navigation</CardTitle>
								</CardHeader>
								<CardContent>
									<nav className="space-y-2">
									<button
										onClick={() => scrollToSection('overview')}
										className={`w-full flex items-center p-2 rounded-lg text-left transition-colors ${
										activeSection === 'overview'
											? 'bg-primary-100 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300'
											: 'hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300'
										}`}
									>
										<Info className="h-4 w-4 mr-2 flex-shrink-0" />
										<span className="text-sm">Overview</span>
										<ChevronRight className="h-3 w-3 ml-auto flex-shrink-0" />
									</button>
									
									{cookiePolicy.categories.map((category) => {
										const Icon = getIcon(category.icon);
										return (
										<button
											key={category._id}
											onClick={() => scrollToSection(category._id)}
											className={`w-full flex items-center p-2 rounded-lg text-left transition-colors ${
											activeSection === category._id
												? 'bg-primary-100 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300'
												: 'hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300'
											}`}
										>
											<Icon className="h-4 w-4 mr-2 flex-shrink-0" />
											<span className="text-sm truncate">{category.name}</span>
											<ChevronRight className="h-3 w-3 ml-auto flex-shrink-0" />
										</button>
										);
									})}
									</nav>

									{/* Quick Actions */}
									<div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
									<h4 className="text-sm font-medium text-gray-900 dark:text-white mb-3">Quick Actions</h4>
									<div className="space-y-2">
										<Button
											variant="outline"
											size="sm"
											fullWidth
											onClick={acceptAllCookies}
										>
										Accept All
										</Button>
										<Button
											variant="outline"
											size="sm"
											fullWidth
											onClick={rejectAllCookies}
										>
										Reject All
										</Button>
										<Button
											variant="ghost"
											size="sm"
											fullWidth
											onClick={resetToDefaults}
											leftIcon={<RotateCcw className="h-4 w-4" />}
										>
											Reset to Defaults
										</Button>
									</div>
									</div>
								</CardContent>
							</Card>
						</div>
					</div>

					{/* Content */}
					<div className="lg:col-span-3">
						{/* Overview Section */}
						<motion.div
							initial={{ opacity: 0, y: 20 }}
							animate={{ opacity: 1, y: 0 }}
							id="overview"
							className="scroll-mt-8 mb-8"
						>
							<Card>
								<CardHeader>
									<CardTitle className="flex items-center text-xl">
										<Info className="h-6 w-6 mr-3 text-primary-600" />
										About Cookies
									</CardTitle>
								</CardHeader>
								<CardContent>
									<div className="space-y-6">
										<div>
											<h4 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
												What are cookies?
											</h4>
											<p className="text-gray-700 dark:text-gray-300 leading-relaxed">
												{cookiePolicy.generalInfo.whatAreCookies}
											</p>
										</div>
										
										<div>
											<h4 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
												Why we use cookies
											</h4>
											<p className="text-gray-700 dark:text-gray-300 leading-relaxed">
												{cookiePolicy.generalInfo.whyWeUseCookies}
											</p>
										</div>
										
										<div>
											<h4 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
											How to control cookies
											</h4>
											<p className="text-gray-700 dark:text-gray-300 leading-relaxed">
												{cookiePolicy.generalInfo.howToControlCookies}
											</p>
										</div>
									</div>
								</CardContent>
							</Card>
						</motion.div>

						{/* Cookie Categories */}
						<div className="space-y-8">
							{cookiePolicy.categories.map((category, index) => {
								const Icon = getIcon(category.icon);
								const isEnabled = cookieSettings[category.name];
								
								return (
									<motion.div
										key={category._id}
										initial={{ opacity: 0, y: 20 }}
										animate={{ opacity: 1, y: 0 }}
										transition={{ delay: index * 0.1 }}
										id={category._id}
										className="scroll-mt-8"
									>
										<Card>
											<CardHeader>
												<div className="flex items-center justify-between">
													<CardTitle className="flex items-center text-xl">
														<Icon className="h-6 w-6 mr-3 text-primary-600" />
														{category.name}
														{category.required && (
															<span className="ml-2 px-2 py-1 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 text-xs rounded-full">
															Required
															</span>
														)}
													</CardTitle>
													
													<button
														onClick={() => toggleCookieCategory(category._id)}
														disabled={category.required}
														className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 ${
															isEnabled ? 'bg-primary-600' : 'bg-gray-200 dark:bg-gray-700'
														} ${category.required ? 'opacity-50 cursor-not-allowed' : ''}`}
													>
														<span
															className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
															isEnabled ? 'translate-x-5' : 'translate-x-0'
															}`}
														/>
													</button>
												</div>
											</CardHeader>
											<CardContent>
												<div className="prose prose-gray dark:prose-invert max-w-none">
													<p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-6">
														{category.description}
													</p>

													{/* Cookie Details */}
													<div className="space-y-4">
														<h4 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
															Cookies in this category:
														</h4>
														
														{category.cookies.map((cookie) => (
															<div key={cookie._id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
																<div className="flex items-start justify-between mb-2">
																	<div>
																		<h5 className="font-medium text-gray-900 dark:text-white">
																			{cookie.name}
																		</h5>
																		<div className="flex items-center space-x-2 mt-1">
																			<span className={`px-2 py-1 rounded-full text-xs font-medium ${
																				cookie.type === 'first-party' 
																					? 'bg-blue-100 dark:bg-blue-900/20 text-blue-800 dark:text-blue-200'
																					: 'bg-orange-100 dark:bg-orange-900/20 text-orange-800 dark:text-orange-200'
																				}`}>
																				{cookie.type === 'first-party' ? 'First-party' : 'Third-party'}
																			</span>
																			{cookie.provider && (
																				<span className="px-2 py-1 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 text-xs rounded-full">
																					{cookie.provider}
																				</span>
																			)}
																		</div>
																	</div>
																	<span className={`h-2 w-2 rounded-full ${
																		isEnabled ? 'bg-success-500' : 'bg-gray-400'
																	}`} />
																</div>
																
																<p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
																	{cookie.purpose}
																</p>
																
																<div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
																	<div>
																		<span className="font-medium text-gray-500 dark:text-gray-400">Duration:</span>
																		<p className="text-gray-700 dark:text-gray-300">{cookie.duration}</p>
																	</div>
																	<div>
																	<span className="font-medium text-gray-500 dark:text-gray-400">Domain:</span>
																		<p className="text-gray-700 dark:text-gray-300">{cookie.domain}</p>
																	</div>
																</div>
																
																{cookie.dataCollected.length > 0 && (
																	<div className="mt-3">
																		<span className="font-medium text-gray-500 dark:text-gray-400 text-xs">Data Collected:</span>
																		<div className="flex flex-wrap gap-1 mt-1">
																			{cookie.dataCollected.map((data, dataIndex) => (
																				<span
																					key={dataIndex}
																					className="px-2 py-1 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 text-xs rounded"
																				>
																					{data}
																				</span>
																			))}
																		</div>
																	</div>
																)}
															</div>
														))}
													</div>

													<div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
														<p className="text-xs text-gray-500 dark:text-gray-400">
															Last updated: {new Date(category.lastUpdated).toLocaleDateString()}
														</p>
													</div>
												</div>
											</CardContent>
										</Card>
									</motion.div>
								);
							})}
						</div>

						{/* Cookie Consent Information */}
						<div className="mt-12">
							<Card>
								<CardHeader>
									<CardTitle>Cookie Consent</CardTitle>
								</CardHeader>
								<CardContent>
									<p className="text-gray-600 dark:text-gray-300 leading-relaxed">
										{cookiePolicy.generalInfo.cookieConsent}
									</p>
								</CardContent>
							</Card>
						</div>

						{/* Browser Instructions */}
						<div className="mt-8">
							<Card>
								<CardHeader>
									<CardTitle>Browser Cookie Controls</CardTitle>
								</CardHeader>
								<CardContent>
									<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
										<div>
											<h4 className="font-medium text-gray-900 dark:text-white mb-3">Popular Browsers</h4>
											<div className="space-y-2 text-sm">
												<a href="https://support.google.com/chrome/answer/95647" target="_blank" rel="noopener noreferrer" className="flex items-center text-primary-600 dark:text-primary-400 hover:text-primary-500">
													Google Chrome
													<ExternalLink className="h-3 w-3 ml-1" />
												</a>
												<a href="https://support.mozilla.org/en-US/kb/enhanced-tracking-protection-firefox-desktop" target="_blank" rel="noopener noreferrer" className="flex items-center text-primary-600 dark:text-primary-400 hover:text-primary-500">
													Mozilla Firefox
													<ExternalLink className="h-3 w-3 ml-1" />
												</a>
												<a href="https://support.apple.com/guide/safari/manage-cookies-and-website-data-sfri11471/mac" target="_blank" rel="noopener noreferrer" className="flex items-center text-primary-600 dark:text-primary-400 hover:text-primary-500">
													Safari
													<ExternalLink className="h-3 w-3 ml-1" />
												</a>
												<a href="https://support.microsoft.com/en-us/microsoft-edge/delete-cookies-in-microsoft-edge-63947406-40ac-c3b8-57b9-2a946a29ae09" target="_blank" rel="noopener noreferrer" className="flex items-center text-primary-600 dark:text-primary-400 hover:text-primary-500">
													Microsoft Edge
													<ExternalLink className="h-3 w-3 ml-1" />
												</a>
											</div>
										</div>
										
										<div>
											<h4 className="font-medium text-gray-900 dark:text-white mb-3">Opt-out Tools</h4>
											<div className="space-y-2 text-sm">
												<a href="https://tools.google.com/dlpage/gaoptout" target="_blank" rel="noopener noreferrer" className="flex items-center text-primary-600 dark:text-primary-400 hover:text-primary-500">
													Google Analytics Opt-out
													<ExternalLink className="h-3 w-3 ml-1" />
												</a>
												<a href="https://optout.networkadvertising.org/" target="_blank" rel="noopener noreferrer" className="flex items-center text-primary-600 dark:text-primary-400 hover:text-primary-500">
													NAI Opt-out
													<ExternalLink className="h-3 w-3 ml-1" />
												</a>
												<a href="https://optout.aboutads.info/" target="_blank" rel="noopener noreferrer" className="flex items-center text-primary-600 dark:text-primary-400 hover:text-primary-500">
													DAA Opt-out
													<ExternalLink className="h-3 w-3 ml-1" />
												</a>
											</div>
										</div>
									</div>
								</CardContent>
							</Card>
						</div>
					</div>
				</div>

				{/* Sticky Save Bar */}
				{hasChanges && (
					<motion.div
						initial={{ opacity: 0, y: 20 }}
						animate={{ opacity: 1, y: 0 }}
						className="fixed bottom-4 left-1/2 transform -translate-x-1/2 bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4 flex items-center gap-4 z-50 border border-gray-200 dark:border-gray-700"
					>
						<span className="text-sm text-gray-600 dark:text-gray-400">
							You have unsaved changes
						</span>
						<div className="flex gap-2">
							<Button
								variant="outline"
								size="sm"
								onClick={resetToDefaults}
								leftIcon={<RotateCcw className="h-4 w-4" />}
							>
								Reset
							</Button>
							<Button
								size="sm"
								onClick={saveSettings}
								isLoading={saving}
								leftIcon={<Save className="h-4 w-4" />}
							>
								Save Preferences
							</Button>
						</div>
					</motion.div>
				)}
			</div>
		</div>
	);
};