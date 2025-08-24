import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { FileText, Shield, Database, Settings, Share2, ShieldCheck, Clock, CheckCircle, AlertTriangle, Scale, Handshake, UserCheck, FolderOpen, Ban, ShieldX,ChevronRight,Mail,Download } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { useData } from '../contexts/DataContext';
import LoadingSpinner from '../components/overlays/LoadingSpinner';
import { useNavigate } from 'react-router-dom'
import jsPDF from 'jspdf'; // Add this import at the top
import SEOManager from '../hooks/SEOManager';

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
		};
		return icons[iconName] || FileText;
	};

export const TermsPage = () => {
	const{
		isLoading,
		termsMeta,
		termsSections,
	} = useData();
	const navigate = useNavigate();
	
	const [termsOfServiceMeta, setTermsOfServiceMeta] = useState(null);
	const [termsOfService, setTermsOfService] = useState(null);
	const [activeSection, setActiveSection] = useState('');

	
	const scrollToSection = (sectionId) => {
		setActiveSection(sectionId);
		const element = document.getElementById(sectionId);
		if (element) {
			element.scrollIntoView({ behavior: 'smooth' });
		}
	};
	useEffect(()=>{
		if(termsSections && termsMeta){
			setTermsOfServiceMeta(termsMeta);
			setTermsOfService(termsSections);
		}
	},[termsMeta,termsSections])
	

	// PDF generation handler
	const handleDownloadPdf = () => {
		const doc = new jsPDF({
			unit: 'pt',
			format: 'a4',
			putOnlyUsedFonts: true
		});
		let y = 40;
		doc.setFontSize(22);
		doc.text('Open Beam | Terms of Service', 40, y);
		y += 30;
		doc.setFontSize(12);
		doc.text(`Last Updated: ${termsOfServiceMeta?.lastUpdated ? new Date(termsOfServiceMeta.lastUpdated).toLocaleDateString() : ''}`, 40, y);
		y += 30;

		if (termsOfService && termsOfService.length > 0) {
			termsOfService.forEach((section, idx) => {
				doc.setFontSize(16);
				doc.text(`${idx + 1}. ${section.title}`, 40, y);
				y += 20;
				doc.setFontSize(11);
				const splitContent = doc.splitTextToSize(section.content || '', 500);
				splitContent.forEach(line => {
					if (y > 780) { doc.addPage(); y = 40; }
					doc.text(line, 50, y);
					y += 15;
				});
				if (section.subsections) {
					section.subsections.forEach((sub, subIdx) => {
						if (y > 780) { doc.addPage(); y = 40; }
						doc.setFontSize(13);
						doc.text(`- ${sub.title}`, 60, y);
						y += 15;
						doc.setFontSize(11);
						const subSplit = doc.splitTextToSize(sub.content || '', 480);
						subSplit.forEach(line => {
							if (y > 780) { doc.addPage(); y = 40; }
							doc.text(line, 70, y);
							y += 13;
						});
					});
				}
				y += 10;
			});
		}

		doc.save('Terms_of_Service.pdf');
	};
	if (!termsOfServiceMeta) {
		return (
			<div className='bg-gray-50 dark:bg-gray-900'>
				<div className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
					<h1 className="text-3xl font-bold text-gray-900 dark:text-white">Terms of Service Not Available</h1>
					<p className="mt-4 text-xl text-gray-600 dark:text-gray-300">
						We're unable to load the terms of service at this time. Please try again later.
					</p>
				</div>
			</div>
		);
	}
	return (
		<div className='bg-gray-50 dark:bg-gray-900'>
			<SEOManager
				title={termsOfServiceMeta?.title}
				description={termsOfServiceMeta?.description}
				keywords={termsOfServiceMeta?.keywords}
			/>
			<div className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
				{/* Header */}
				<div className="text-center mb-12">
					<motion.h1
						initial={{ opacity: 0, y: 20 }}
						animate={{ opacity: 1, y: 0 }}
						className="text-4xl font-bold text-gray-900 dark:text-white sm:text-5xl"
					>
						Terms of Service
					</motion.h1>
					<motion.div
						initial={{ opacity: 0, y: 20 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ delay: 0.1 }}
						className="mt-4 space-y-2"
					>
						<p className="text-xl text-gray-600 dark:text-gray-300">
							Legal terms and conditions for using OpenBeam
						</p>
						<div className="flex items-center justify-center space-x-4 text-sm text-gray-500 dark:text-gray-400">
							<span>Last Updated: {new Date(termsOfServiceMeta.lastUpdated).toLocaleDateString()}</span>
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
										{termsOfService && termsOfService.length > 0 && termsOfService.map((section, index) => {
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
							{termsOfService && termsOfService.length > 0 && termsOfService.map((section, index) => {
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
									</motion.div>
								)
							})}
						</div>

						{/* Contact Section */}
						<div className="mt-12">
							<Card>
								<CardHeader>
									<CardTitle>Questions About These Terms?</CardTitle>
								</CardHeader>
								<CardContent>
									<p className="text-gray-600 dark:text-gray-300 mb-6">
										If you have any questions about these Terms of Service or need legal clarification, 
										please don't hesitate to contact us.
									</p>
									<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
										<Button
											variant="outline"
											fullWidth
											leftIcon={<Mail className="h-5 w-5" />}
											onClick={() => navigate('/contact')}
										>
											Contact Legal Team
										</Button>
										<Button
											variant="outline"
											fullWidth
											leftIcon={<Download className="h-5 w-5" />}
											onClick={handleDownloadPdf}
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
		</div>
	);
};