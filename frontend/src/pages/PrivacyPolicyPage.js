import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useDispatch, useSelector } from 'react-redux';
import { 
	Shield, 
	Eye, 
	Lock, 
	Database, 
	Share2, 
	Cookie, 
	Mail, 
	Calendar,
	FileText,
	ExternalLink,
	ChevronRight
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { fetchLegalSettings } from '../store-slice/legal-slice';


export const PrivacyPolicyPage = () => {
	const{
		isLoading,
		LegalSettings
	} = useSelector(state=> state.legalSetting);
	const dispatch = useDispatch();
	const [privacyPolicyMeta,setPrivacyPolicyMeta] = useState(null);
	const [privacyPolicy, setPrivacyPolicy] = useState([]);
	const [activeSection, setActiveSection] = useState('');
	// const [loading, setLoading] = useState(true);

	// Mock API call to fetch privacy policy
	/* useEffect(() => {
		const fetchPrivacyPolicy = async () => {
			setLoading(true);
			
			// Simulate API delay
			await new Promise(resolve => setTimeout(resolve, 1000));

			const mockPrivacyPolicy = {
				version: '2.1',
				effectiveDate: '2024-01-01T00:00:00Z',
				lastUpdated: '2024-02-15T10:00:00Z',
				sections: [
				{
					id: 'introduction',
					title: 'Introduction',
					content: 'At BeamDrop, we take your privacy seriously. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our file sharing service. We are committed to protecting your personal information and your right to privacy.',
					icon: 'Shield',
					lastUpdated: '2024-02-15T10:00:00Z'
				},
				{
					id: 'information-collection',
					title: 'Information We Collect',
					content: 'We collect information you provide directly to us, information we obtain automatically when you use our services, and information from third parties.',
					icon: 'Database',
					lastUpdated: '2024-02-10T14:30:00Z',
					subsections: [
						{
							id: 'personal-info',
							title: 'Personal Information',
							content: 'When you create an account, we collect your email address, name, and password. For premium accounts, we may collect billing information including credit card details (processed securely through our payment processors).'
						},
						{
							id: 'file-data',
							title: 'File Data',
							content: 'We store the files you upload to our service. All files are encrypted using AES-256 encryption before storage. We do not access, view, or analyze the content of your files.'
						},
						{
							id: 'usage-data',
							title: 'Usage Information',
							content: 'We automatically collect information about how you use our service, including IP addresses, browser type, device information, pages visited, and usage patterns.'
						},
						{
							id: 'cookies',
							title: 'Cookies and Tracking',
							content: 'We use cookies and similar technologies to enhance your experience, remember your preferences, and analyze usage patterns. You can control cookie settings through your browser.'
						}
					]
				},
				{
					id: 'information-use',
					title: 'How We Use Your Information',
					content: 'We use the information we collect to provide, maintain, and improve our services, communicate with you, and ensure security.',
					icon: 'Eye',
					lastUpdated: '2024-02-08T09:15:00Z',
					subsections: [
						{
							id: 'service-provision',
							title: 'Service Provision',
							content: 'We use your information to operate our file sharing service, process uploads and downloads, manage your account, and provide customer support.'
						},
						{
							id: 'communication',
							title: 'Communication',
							content: 'We may use your email address to send you service-related notifications, security alerts, and updates about our terms or policies.'
						},
						{
							id: 'improvement',
							title: 'Service Improvement',
							content: 'We analyze usage patterns to improve our service, develop new features, and enhance user experience. This analysis is performed on aggregated, anonymized data.'
						},
						{
							id: 'security',
							title: 'Security and Fraud Prevention',
							content: 'We use your information to detect and prevent fraud, abuse, and security incidents, and to maintain the safety and integrity of our service.'
						}
					]
				},
				{
					id: 'information-sharing',
					title: 'Information Sharing and Disclosure',
					content: 'We do not sell, trade, or otherwise transfer your personal information to third parties except as described in this policy.',
					icon: 'Share2',
					lastUpdated: '2024-02-05T16:20:00Z',
					subsections: [
						{
							id: 'service-providers',
							title: 'Service Providers',
							content: 'We may share information with trusted third-party service providers who assist us in operating our service, such as cloud storage providers, payment processors, and analytics services.'
						},
						{
							id: 'legal-requirements',
							title: 'Legal Requirements',
							content: 'We may disclose your information if required by law, court order, or government request, or to protect our rights, property, or safety, or that of our users or the public.'
						},
						{
							id: 'business-transfers',
							title: 'Business Transfers',
							content: 'In the event of a merger, acquisition, or sale of assets, your information may be transferred as part of the transaction. We will notify you of any such change in ownership.'
						},
						{
							id: 'consent',
							title: 'With Your Consent',
							content: 'We may share your information for any other purpose with your explicit consent.'
						}
					]
				},
				{
					id: 'data-security',
					title: 'Data Security',
					content: 'We implement appropriate technical and organizational measures to protect your personal information against unauthorized access, alteration, disclosure, or destruction.',
					icon: 'Lock',
					lastUpdated: '2024-02-12T11:45:00Z',
					subsections: [
						{
							id: 'encryption',
							title: 'Encryption',
							content: 'All files are encrypted using AES-256 encryption before storage. Data in transit is protected using TLS encryption. Encryption keys are managed securely and separately from encrypted data.'
						},
						{
							id: 'access-controls',
							title: 'Access Controls',
							content: 'We implement strict access controls to limit who can access your data. Our employees undergo background checks and are trained on data protection practices.'
						},
						{
							id: 'infrastructure',
							title: 'Infrastructure Security',
							content: 'Our infrastructure is hosted on secure, SOC 2 compliant cloud platforms with regular security audits, monitoring, and incident response procedures.'
						},
						{
							id: 'data-retention',
							title: 'Data Retention',
							content: 'We retain your personal information only as long as necessary to provide our services and comply with legal obligations. Files are automatically deleted according to your chosen retention period.'
						}
					]
				},
				{
					id: 'user-rights',
					title: 'Your Rights and Choices',
					content: 'You have certain rights regarding your personal information, including the right to access, update, delete, and control how your information is used.',
					icon: 'FileText',
					lastUpdated: '2024-02-01T13:30:00Z',
					subsections: [
						{
							id: 'access-update',
							title: 'Access and Update',
							content: 'You can access and update your account information at any time through your account settings. You can also request a copy of your personal data.'
						},
						{
							id: 'deletion',
							title: 'Data Deletion',
							content: 'You can delete your account and associated data at any time. Upon deletion, your files and personal information will be permanently removed from our systems.'
						},
						{
							id: 'portability',
							title: 'Data Portability',
							content: 'You have the right to export your data in a commonly used format. You can download your files and account information from your dashboard.'
						},
						{
							id: 'marketing',
							title: 'Marketing Communications',
							content: 'You can opt out of marketing communications at any time by clicking the unsubscribe link in emails or updating your preferences in your account settings.'
						}
					]
				},
				{
					id: 'cookies-policy',
					title: 'Cookies and Tracking Technologies',
					content: 'We use cookies and similar technologies to enhance your experience and analyze usage patterns.',
					icon: 'Cookie',
					lastUpdated: '2024-01-28T08:00:00Z',
					subsections: [
					{
						id: 'cookie-types',
						title: 'Types of Cookies',
						content: 'We use essential cookies for service functionality, performance cookies for analytics, and preference cookies to remember your settings. We do not use advertising cookies.'
					},
					{
						id: 'cookie-control',
						title: 'Cookie Control',
						content: 'You can control cookies through your browser settings. Note that disabling certain cookies may affect the functionality of our service.'
					},
					{
						id: 'third-party',
						title: 'Third-Party Tracking',
						content: 'We use Google Analytics to understand how our service is used. You can opt out of Google Analytics tracking using the Google Analytics opt-out browser add-on.'
					}
					]
				},
				{
					id: 'international-transfers',
					title: 'International Data Transfers',
					content: 'Your information may be transferred to and processed in countries other than your own. We ensure appropriate safeguards are in place for such transfers.',
					icon: 'ExternalLink',
					lastUpdated: '2024-01-25T15:45:00Z'
				},
				{
					id: 'children-privacy',
					title: 'Children\'s Privacy',
					content: 'Our service is not intended for children under 13. We do not knowingly collect personal information from children under 13. If we become aware of such collection, we will delete the information immediately.',
					icon: 'Shield',
					lastUpdated: '2024-01-20T12:00:00Z'
				},
				{
					id: 'policy-changes',
					title: 'Changes to This Policy',
					content: 'We may update this Privacy Policy from time to time. We will notify you of any material changes by email or through our service. Your continued use of our service after changes become effective constitutes acceptance of the updated policy.',
					icon: 'Calendar',
					lastUpdated: '2024-01-15T10:30:00Z'
				},
				{
					id: 'contact',
					title: 'Contact Us',
					content: 'If you have any questions about this Privacy Policy or our privacy practices, please contact us at privacy@beamdrop.com or through our support channels.',
					icon: 'Mail',
					lastUpdated: '2024-01-10T14:15:00Z'
				}
				]
			};

			setPrivacyPolicy(mockPrivacyPolicy);
			setActiveSection(mockPrivacyPolicy.sections[0].id);
			setLoading(false);
		};

		fetchPrivacyPolicy();
	}, []); */

	const getIcon = (iconName) => {
		const icons = {
			Shield,
			Eye,
			Lock,
			Database,
			Share2,
			Cookie,
			Mail,
			Calendar,
			FileText,
			ExternalLink
		};
		return icons[iconName] || Shield;
	};

	const scrollToSection = (sectionId) => {
		setActiveSection(sectionId);
		const element = document.getElementById(sectionId);
		if (element) {
			element.scrollIntoView({ behavior: 'smooth' });
		}
	};
	useEffect(()=>{
		dispatch(fetchLegalSettings());
	},[dispatch])
	useEffect(()=>{
		if(LegalSettings){
			setPrivacyPolicy(LegalSettings.privacyPolicySections);
			setPrivacyPolicyMeta(LegalSettings.privacyPolicyMeta);
		}
	},[LegalSettings])
	console.log("privacyPolicy: ",privacyPolicy);

	if (isLoading) {
		return (
			<div className="flex items-center justify-center min-h-screen">
				<div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-600"></div>
			</div>
		);
	}

	if (!privacyPolicy || !privacyPolicyMeta) {
		return (
			<div className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
				<h1 className="text-3xl font-bold text-gray-900 dark:text-white">Privacy Policy Not Available</h1>
				<p className="mt-4 text-xl text-gray-600 dark:text-gray-300">
					We're unable to load the privacy policy at this time. Please try again later.
				</p>
			</div>
		);
	}

	return (
		<div className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
			{/* Header */}
			<div className="text-center mb-12">
				<motion.h1
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					className="text-4xl font-bold text-gray-900 dark:text-white sm:text-5xl"
				>
					Privacy Policy
				</motion.h1>
				<motion.div
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ delay: 0.1 }}
					className="mt-4 space-y-2"
				>
					<p className="text-xl text-gray-600 dark:text-gray-300">
						How we collect, use, and protect your information
					</p>
					<div className="flex items-center justify-center space-x-4 text-sm text-gray-500 dark:text-gray-400">
						<span>Version {privacyPolicyMeta?.version}</span>
						<span>•</span>
						<span>Effective: {new Date(privacyPolicyMeta?.effectiveDate).toLocaleDateString()}</span>
						<span>•</span>
						<span>Last Updated: {new Date(privacyPolicyMeta?.lastUpdated).toLocaleDateString()}</span>
					</div>
				</motion.div>
			</div>

			<div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
				{/* Table of Contents */}
				<div className="lg:col-span-1">
					<div className="sticky top-8">
						<Card>
							<CardHeader>
								<CardTitle className="text-lg">Table of Contents</CardTitle>
							</CardHeader>
							<CardContent>
								<nav className="space-y-2">
									{privacyPolicy && privacyPolicy.length > 0 && privacyPolicy.map((section, index) => {
										const Icon = getIcon(section.icon);
										return (
											<button
												key={section._id}
												onClick={() => scrollToSection(section._id)}
												className={`w-full flex items-center p-2 rounded-lg text-left transition-colors ${
												activeSection === section._id
													? 'bg-primary-100 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300'
													: 'hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300'
												}`}
											>
												<Icon className="h-4 w-4 mr-2 flex-shrink-0" />
												<span className="text-sm truncate">{section.title}</span>
												<ChevronRight className="h-3 w-3 ml-auto flex-shrink-0" />
											</button>
										);
									})}
								</nav>
							</CardContent>
						</Card>
					</div>
				</div>

				{/* Content */}
				<div className="lg:col-span-3">
					<div className="space-y-8">
						{privacyPolicy && privacyPolicy.length > 0 && privacyPolicy.map((section, index) => {
							const Icon = getIcon(section.icon);
							return (
								<motion.div
									key={section._id}
									initial={{ opacity: 0, y: 20 }}
									animate={{ opacity: 1, y: 0 }}
									transition={{ delay: index * 0.1 }}
									id={section._id}
									className="scroll-mt-8"
								>
									<Card>
										<CardHeader>
											<CardTitle className="flex items-center text-xl">
												<Icon className="h-6 w-6 mr-3 text-primary-600" />
												{section.title}
											</CardTitle>
										</CardHeader>
										<CardContent>
											<div className="prose prose-gray dark:prose-invert max-w-none">
												<p className="text-gray-700 dark:text-gray-300 leading-relaxed">
													{section.content}
												</p>

												{section.subsections && (
													<div className="mt-6 space-y-6">
														{section.subsections.map((subsection) => (
															<div key={subsection._id}>
																<h4 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
																	{subsection.title}
																</h4>
																<p className="text-gray-700 dark:text-gray-300 leading-relaxed">
																	{subsection.content}
																</p>
															</div>
														))}
													</div>
												)}

												<div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
													<p className="text-xs text-gray-500 dark:text-gray-400">
														Last updated: {new Date(section.lastUpdated).toLocaleDateString()}
													</p>
												</div>
											</div>
										</CardContent>
									</Card>
								</motion.div>
							);
						})}
					</div>

					{/* Contact Section */}
					<div className="mt-12">
						<Card>
							<CardHeader>
								<CardTitle>Questions About Privacy?</CardTitle>
							</CardHeader>
							<CardContent>
								<p className="text-gray-600 dark:text-gray-300 mb-6">
									If you have any questions about this Privacy Policy or our privacy practices, 
									we're here to help.
								</p>
								<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
									<Button
										variant="outline"
										fullWidth
										leftIcon={<Mail className="h-5 w-5" />}
									>
										Email Privacy Team
									</Button>
									<Button
										variant="outline"
										fullWidth
										leftIcon={<FileText className="h-5 w-5" />}
									>
										Download PDF
									</Button>
								</div>
							</CardContent>
						</Card>
					</div>
				</div>
			</div>
		</div>
	);
};