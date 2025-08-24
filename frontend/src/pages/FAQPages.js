import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
	Search, 
	ChevronDown, 
	ChevronUp, 
	HelpCircle, 
	MessageCircle, 
	Mail,
	Phone,
	Book,
	Zap,
	Users,
	Settings,
	FolderUp,
	ShieldCheck,
	Bell,
	UserCircle,
	Shield,
	CreditCard,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { useDispatch, useSelector } from 'react-redux';
import { fetchLegalSettings, setHelpFullAndNotFaqs } from '../store-slice/legal-slice';
import LoadingSpinner from '../components/overlays/LoadingSpinner';
import SEOManager from '../hooks/SEOManager';
import { CLIENT_URL } from '../config';


export const FAQPage = () => {
	const {
		isLoading,
		faqsMeta,
		faqCategories,
		faqs,
	} = useSelector(state=> state.legalSetting);
	const dispatch = useDispatch();
	const [selectedCategory, setSelectedCategory] = useState('all');
	const [searchQuery, setSearchQuery] = useState('');
	const [expandedFAQ, setExpandedFAQ] = useState(null);
	const[filteredFAQs,setFiltersFaqs] = useState([]);


	const getCategoryIcon = (iconName) => {
		const icons = {
			HelpCircle,
			FolderUp,
			ShieldCheck,
			Bell,
			UserCircle,
			Shield,
			CreditCard,
			Zap,
			CreditCard,
			Settings,
			Users
		};
		return icons[iconName] || HelpCircle;
	};
	useEffect(()=>{
		dispatch(fetchLegalSettings());
	},[])
	useEffect(()=>{
		if(faqs){
			setFiltersFaqs(faqs.filter(faq => {
				const matchesCategory = selectedCategory === 'all' || faq.category === selectedCategory;
				const matchesSearch = searchQuery === '' || 
				faq.question?.toLowerCase().includes(searchQuery.toLowerCase()) ||
				faq.answer?.toLowerCase().includes(searchQuery.toLowerCase()) ||
				faq.tags?.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()));
				return matchesCategory && matchesSearch;
			}));
		}
	},[faqs,faqCategories,faqsMeta,selectedCategory])

	const getCategoryColor = (color) => {
		const colors = {
			blue: 'text-blue-600 bg-blue-100 dark:bg-blue-900/20',
			green: 'text-green-600 bg-green-100 dark:bg-green-900/20',
			purple: 'text-purple-600 bg-purple-100 dark:bg-purple-900/20',
			orange: 'text-orange-600 bg-orange-100 dark:bg-orange-900/20',
			red: 'text-red-600 bg-red-100 dark:bg-red-900/20',
			indigo: 'text-indigo-600 bg-indigo-100 dark:bg-indigo-900/20'
		};
		return colors[color] || colors.blue;
	};

	

	const toggleFAQ = (faqId) => {
		setExpandedFAQ(expandedFAQ === faqId ? null : faqId);
	};

	const markHelpful = (faqId, helpful) => {
		dispatch(setHelpFullAndNotFaqs({faqId,helpful}));
	};


	return (
		<div className="bg-gray-50 dark:bg-gray-900">
			<SEOManager
				title={faqsMeta?.title || "Frequently Asked Questions – Openbeam"}
				description={faqsMeta?.description || "Find answers to common questions about OpenBeam."}
				keywords={faqsMeta?.keywords || "FAQs, OpenBeam, Help Center"}
				canonical={`${CLIENT_URL}/faq`}
			/>
			<div className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
				{/* Header */}
				<div className="text-center mb-12">
					<motion.h1
						initial={{ opacity: 0, y: 20 }}
						animate={{ opacity: 1, y: 0 }}
						className="text-4xl font-bold text-gray-900 dark:text-white sm:text-5xl"
					>
						Frequently Asked Questions
					</motion.h1>
					<motion.p
						initial={{ opacity: 0, y: 20 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ delay: 0.1 }}
						className="mt-4 text-xl text-gray-600 dark:text-gray-300"
					>
						Find answers to common questions about OpenBeam
					</motion.p>
				</div>

				{/* Search */}
				<div className="max-w-2xl mx-auto mb-12">
					<Input
						type="text"
						placeholder="Search FAQs..."
						value={searchQuery}
						onChange={(e) => setSearchQuery(e.target.value)}
						leftIcon={<Search className="h-5 w-5" />}
						fullWidth
					/>
				</div>

				{/* Categories */}
				<div className="mb-12">
					<h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Browse by Category</h2>
					<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
					<motion.button
						whileHover={{ scale: 1.02 }}
						whileTap={{ scale: 0.98 }}
						onClick={() => setSelectedCategory('all')}
						className={`p-4 rounded-lg border-2 transition-colors text-left ${
						selectedCategory === 'all'
							? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
							: 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
						}`}
					>
						<div className="flex items-center">
							<div className="p-2 bg-primary-100 dark:bg-primary-900/20 rounded-lg mr-3">
								<Book className="h-5 w-5 text-primary-600" />
							</div>
							<div>
								<h3 className="font-medium text-gray-900 dark:text-white">All Categories</h3>
								<p className="text-sm text-gray-500 dark:text-gray-400">{faqs.length} questions</p>
							</div>
						</div>
					</motion.button>

					{faqCategories && faqCategories.length > 0 && faqCategories.map((category, index) => {
						const Icon = getCategoryIcon(category.icon);
							return (
								<motion.button
									key={category._id}
									initial={{ opacity: 0, y: 20 }}
									animate={{ opacity: 1, y: 0 }}
									transition={{ delay: index * 0.1 }}
									whileHover={{ scale: 1.02 }}
									whileTap={{ scale: 0.98 }}
									onClick={() => setSelectedCategory(category.name)}
									className={`p-4 rounded-lg border-2 transition-colors text-left ${
									selectedCategory === category.name
										? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
										: 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
									}`}
								>
									<div className="flex items-center">
										<div className={`p-2 rounded-lg mr-3 ${getCategoryColor(category.color)}`}>
											<Icon className="h-5 w-5" />
										</div>
										<div>
											<h3 className="font-medium text-gray-900 dark:text-white">{category.name}</h3>
											<p className="text-sm text-gray-500 dark:text-gray-400">{faqs.filter(faq=> faq.category === category.name).length} Questions</p>
										</div>
									</div>
								</motion.button>
							);
						})}
					</div>
				</div>

				{/* FAQs */}
				<div className="max-w-4xl mx-auto">
					<div className="flex items-center justify-between mb-6">
						<h2 className="text-2xl font-bold text-gray-900 dark:text-white">
							{selectedCategory === 'all' 
								? 'All Questions' 
								: faqCategories?.find(c => c._id === selectedCategory)?.name
							}
						</h2>
						<span className="text-sm text-gray-500 dark:text-gray-400">
							{filteredFAQs?.length} question{filteredFAQs.length !== 1 ? 's' : ''}
						</span>
					</div>

					{filteredFAQs && filteredFAQs.length === 0 ? (
						<Card>
							<CardContent className="p-12 text-center">
								<HelpCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
								<h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
									No questions found
								</h3>
								<p className="text-gray-500 dark:text-gray-400">
									Try adjusting your search or browse a different category.
								</p>
							</CardContent>
						</Card>
					) : (
						<div className="space-y-4">
							<AnimatePresence>
							{filteredFAQs.map((faq, index) => (
								<motion.div
									key={faq._id}
									initial={{ opacity: 0, y: 20 }}
									animate={{ opacity: 1, y: 0 }}
									exit={{ opacity: 0, y: -20 }}
									transition={{ delay: index * 0.05 }}
								>
									<Card>
										<CardContent className="p-0">
											<button
												onClick={() => toggleFAQ(faq._id)}
												className="w-full p-6 text-left hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
											>
												<div className="flex items-center justify-between">
													<h3 className="text-lg font-medium text-gray-900 dark:text-white pr-4">
														{faq.question}
													</h3>
													{expandedFAQ === faq._id ? (
														<ChevronUp className="h-5 w-5 text-gray-500 flex-shrink-0" />
													) : (
														<ChevronDown className="h-5 w-5 text-gray-500 flex-shrink-0" />
													)}
												</div>
											</button>
											
											<AnimatePresence>
												{expandedFAQ === faq._id && (
													<motion.div
														initial={{ opacity: 0, height: 0 }}
														animate={{ opacity: 1, height: 'auto' }}
														exit={{ opacity: 0, height: 0 }}
														transition={{ duration: 0.2 }}
													>
														<div className="px-6 pb-6">
															<div className="border-t border-gray-200 dark:border-gray-700 pt-4">
																<p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
																	{faq.answer}
																</p>
																
																{/* Tags */}
																{faq.tags.length > 0 && (
																	<div className="flex flex-wrap gap-2 mb-4">
																		{faq.tags.map((tag, tagIndex) => (
																			<span
																				key={tagIndex}
																				className="px-2 py-1 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 text-xs rounded-full"
																			>
																				{tag}
																			</span>
																		))}
																	</div>
																)}
																
																{/* Helpful buttons */}
																<div className="flex items-center justify-between">
																	<div className="flex items-center space-x-4">
																		<span className="text-sm text-gray-500 dark:text-gray-400">
																			Was this helpful?
																		</span>
																		<div className="flex space-x-2">
																			<Button
																				variant="outline"
																				size="sm"
																				onClick={() => markHelpful(faq._id, true)}
																			>
																				👍 {faq.helpfull}
																			</Button>
																			<Button
																				variant="outline"
																				size="sm"
																				onClick={() => markHelpful(faq._id, false)}
																			>
																				👎 {faq.notHelpful}
																			</Button>
																		</div>
																	</div>
																	<span className="text-xs text-gray-400">
																		Updated {new Date(faq.lastUpdated).toLocaleDateString()}
																	</span>
																</div>
															</div>
														</div>
													</motion.div>
												)}
											</AnimatePresence>
										</CardContent>
									</Card>
								</motion.div>
							))}
							</AnimatePresence>
						</div>
					)}
				</div>

				{/* Contact Support */}
				<div className="mt-16 max-w-4xl mx-auto">
					<Card>
						<CardHeader>
							<CardTitle className="text-center">Still need help?</CardTitle>
						</CardHeader>
						<CardContent>
							<p className="text-center text-gray-600 dark:text-gray-300 mb-6">
								Can't find what you're looking for? Our support team is here to help.
							</p>
							<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
								<Button
									variant="outline"
									fullWidth
									leftIcon={<MessageCircle className="h-5 w-5" />}
								>
									Live Chat
								</Button>
								<Button
									variant="outline"
									fullWidth
									leftIcon={<Mail className="h-5 w-5" />}
								>
									Email Support
								</Button>
								<Button
									variant="outline"
									fullWidth
									leftIcon={<Phone className="h-5 w-5" />}
								>
									Call Us
								</Button>
							</div>
						</CardContent>
					</Card>
				</div>
			</div>
		</div>
	);
};