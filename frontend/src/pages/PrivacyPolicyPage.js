import { useMemo, useState} from 'react';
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
	ChevronRight,
	CheckCircle,
	Clock,
	Settings
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { useData } from '../contexts/DataContext';
import LoadingSpinner from '../components/overlays/LoadingSpinner';
import SEOManager from '../hooks/SEOManager';
import { CLIENT_URL } from '../config';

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
		ExternalLink,
		CheckCircle,
		Clock,
		Settings,
	};
	return icons[iconName] || Shield;
};
export const PrivacyPolicyPage = () => {
	const{
		legalSetting,
	} = useData();
	const{
		privacyPolicyMeta,
		privacyPolicySections,
	} = useMemo(()=>{
		if(legalSetting){
			return {
				privacyPolicyMeta: legalSetting.privacyPolicyMeta || {},
				privacyPolicySections: legalSetting.privacyPolicySections || []
			}
		}
	},[legalSetting])


	const [activeSection, setActiveSection] = useState('');
	

	const scrollToSection = (sectionId) => {
		setActiveSection(sectionId);
		const element = document.getElementById(sectionId);
		if (element) {
			element.scrollIntoView({ behavior: 'smooth' });
		}
	};
	return (
		<div className='bg-gray-50 dark:bg-gray-900'>
			<SEOManager
				pageType='webpage'
				title={privacyPolicyMeta?.title || 'Privacy Policy | OpenBeam'}
				description={privacyPolicyMeta?.description || 'Read how OpenBeam collects, uses, and protects your information.'}
				keywords={privacyPolicyMeta?.keywords}
				canonical={`${CLIENT_URL}/privacy-policy`}
			/>
			<div className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
				{/* Header */}
				<div className="text-center mb-12">
					<h2
						className="text-4xl font-bold text-gray-900 dark:text-white sm:text-5xl"
					>
						Privacy Policy
					</h2>
					<div
						className="mt-4 space-y-2"
					>
						<p className="text-xl text-gray-600 dark:text-gray-300">
							How we collect, use, and protect your information
						</p>
						<div className="flex items-center justify-center space-x-4 text-sm text-gray-500 dark:text-gray-400">
							<span>Last Updated: {new Date(privacyPolicyMeta?.lastUpdated).toLocaleDateString()}</span>
						</div>
					</div>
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
										{privacyPolicySections && privacyPolicySections.length > 0 && privacyPolicySections.map((section, index) => {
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
							{privacyPolicySections && privacyPolicySections.length > 0 && privacyPolicySections.map((section, index) => {
								const Icon = getIcon(section.icon);
								return (
									<div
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
																	<h4 className="text-lg font-medium text-gray-900 dark:text-white mb-1">
																		{subsection.title}
																	</h4>
																	<ul className="list-disc list-inside text-gray-700 dark:text-gray-300 leading-relaxed">
																		<li>{subsection.content}</li>
																	</ul>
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
									</div>
								);
							})}
						</div>

					</div>
				</div>
			</div>
		</div>
	);
};