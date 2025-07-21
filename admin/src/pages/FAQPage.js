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
	Shield,
	Zap,
	Users,
	CreditCard,
	Settings
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';


export const FAQPage = () => {
	const [faqs, setFaqs] = useState([]);
	const [categories, setCategories] = useState([]);
	const [selectedCategory, setSelectedCategory] = useState('all');
	const [searchQuery, setSearchQuery] = useState('');
	const [expandedFAQ, setExpandedFAQ] = useState(null);
	const [loading, setLoading] = useState(true);

	// Mock API call to fetch FAQs and categories
	useEffect(() => {
		const fetchFAQData = async () => {
		setLoading(true);
		
		// Simulate API delay
		await new Promise(resolve => setTimeout(resolve, 1000));

		// Mock categories data
		const mockCategories = [
			{
				id: 'general',
				name: 'General',
				description: 'Basic questions about BeamDrop',
				icon: 'HelpCircle',
				color: 'blue',
				count: 8
			},
			{
				id: 'security',
				name: 'Security & Privacy',
				description: 'Questions about data security and privacy',
				icon: 'Shield',
				color: 'green',
				count: 6
			},
			{
				id: 'features',
				name: 'Features',
				description: 'How to use BeamDrop features',
				icon: 'Zap',
				color: 'purple',
				count: 12
			},
			{
				id: 'account',
				name: 'Account & Billing',
				description: 'Account management and billing questions',
				icon: 'CreditCard',
				color: 'orange',
				count: 7
			},
			{
				id: 'technical',
				name: 'Technical Support',
				description: 'Technical issues and troubleshooting',
				icon: 'Settings',
				color: 'red',
				count: 9
			},
			{
				id: 'collaboration',
				name: 'Collaboration',
				description: 'Team features and sharing',
				icon: 'Users',
				color: 'indigo',
				count: 5
			}
		];

		// Mock FAQs data
		const mockFAQs = [
			// General Category
			{
				id: 'faq1',
				question: 'What is BeamDrop?',
				answer: 'BeamDrop is a secure file sharing platform that allows you to share files with end-to-end encryption. You can upload files, generate secure links, and share them with anyone without requiring them to create an account.',
				category: 'general',
				tags: ['basics', 'introduction'],
				helpful: 45,
				notHelpful: 2,
				lastUpdated: '2024-02-20T10:00:00Z'
			},
			{
			id: 'faq2',
			question: 'Do I need to create an account to use BeamDrop?',
			answer: 'No, you can use BeamDrop without creating an account for basic file sharing. However, creating an account gives you access to additional features like file history, larger upload limits, longer retention periods, and team collaboration tools.',
			category: 'general',
			tags: ['account', 'registration'],
			helpful: 38,
			notHelpful: 1,
			lastUpdated: '2024-02-19T14:30:00Z'
			},
			{
			id: 'faq3',
			question: 'What file types are supported?',
			answer: 'BeamDrop supports all file types including documents, images, videos, audio files, archives, and more. There are no restrictions on file types, making it perfect for sharing any kind of digital content.',
			category: 'general',
			tags: ['files', 'formats', 'support'],
			helpful: 52,
			notHelpful: 0,
			lastUpdated: '2024-02-18T09:15:00Z'
			},
			{
			id: 'faq4',
			question: 'How long are files stored?',
			answer: 'File retention depends on your account type: Free users get 7 days, Pro users get 30 days, and Team users get 90 days. You can also set custom expiration times when uploading files.',
			category: 'general',
			tags: ['storage', 'retention', 'expiration'],
			helpful: 41,
			notHelpful: 3,
			lastUpdated: '2024-02-17T16:45:00Z'
			},

			// Security Category
			{
			id: 'faq5',
			question: 'How secure is BeamDrop?',
			answer: 'BeamDrop uses end-to-end encryption to protect your files. Files are encrypted on your device before upload and can only be decrypted by recipients with the correct link and password (if set). We use AES-256 encryption and follow industry best practices for security.',
			category: 'security',
			tags: ['encryption', 'security', 'privacy'],
			helpful: 67,
			notHelpful: 1,
			lastUpdated: '2024-02-20T11:30:00Z'
			},
			{
			id: 'faq6',
			question: 'Can BeamDrop staff access my files?',
			answer: 'No, BeamDrop staff cannot access your files due to end-to-end encryption. Files are encrypted on your device before upload, and we only store the encrypted data. Only users with the correct link and password can decrypt and access the files.',
			category: 'security',
			tags: ['privacy', 'access', 'staff'],
			helpful: 59,
			notHelpful: 2,
			lastUpdated: '2024-02-19T13:20:00Z'
			},
			{
			id: 'faq7',
			question: 'What happens to my files after they expire?',
			answer: 'When files expire, they are permanently deleted from our servers and cannot be recovered. We recommend downloading important files before they expire. You can check expiration dates in your file history.',
			category: 'security',
			tags: ['expiration', 'deletion', 'recovery'],
			helpful: 34,
			notHelpful: 1,
			lastUpdated: '2024-02-18T15:10:00Z'
			},

			// Features Category
			{
			id: 'faq8',
			question: 'What is the maximum file size I can upload?',
			answer: 'File size limits depend on your account: Free users can upload files up to 2GB, Pro users up to 10GB, and Team users up to 20GB per file. For larger files, consider using our folder upload feature or splitting files.',
			category: 'features',
			tags: ['upload', 'size', 'limits'],
			helpful: 73,
			notHelpful: 4,
			lastUpdated: '2024-02-20T08:45:00Z'
			},
			{
			id: 'faq9',
			question: 'How do I password protect my files?',
			answer: 'When uploading files, toggle the "Enable Encryption" option and set a password. Recipients will need this password to access the files. You can also generate a random secure password automatically.',
			category: 'features',
			tags: ['password', 'protection', 'encryption'],
			helpful: 48,
			notHelpful: 2,
			lastUpdated: '2024-02-19T12:00:00Z'
			},
			{
			id: 'faq10',
			question: 'Can I share folders with their structure intact?',
			answer: 'Yes! BeamDrop supports folder uploads that maintain the complete directory structure including all subfolders and files. This is perfect for sharing project files, photo albums, or any organized content.',
			category: 'features',
			tags: ['folders', 'structure', 'upload'],
			helpful: 56,
			notHelpful: 1,
			lastUpdated: '2024-02-18T14:30:00Z'
			},
			{
			id: 'faq11',
			question: 'What is Live Share and how does it work?',
			answer: 'Live Share allows real-time file collaboration in virtual rooms. Create a room, share the code with team members, and everyone can upload and download files instantly. Perfect for meetings, workshops, or collaborative projects.',
			category: 'features',
			tags: ['live-share', 'collaboration', 'real-time'],
			helpful: 42,
			notHelpful: 3,
			lastUpdated: '2024-02-17T10:15:00Z'
			},

			// Account & Billing Category
			{
			id: 'faq12',
			question: 'How do I upgrade my account?',
			answer: 'Visit the Pricing page and select the plan that suits your needs. You can upgrade instantly with a credit card or PayPal. Upgrades take effect immediately and you can downgrade at any time.',
			category: 'account',
			tags: ['upgrade', 'pricing', 'billing'],
			helpful: 29,
			notHelpful: 1,
			lastUpdated: '2024-02-20T09:30:00Z'
			},
			{
			id: 'faq13',
			question: 'Can I cancel my subscription anytime?',
			answer: 'Yes, you can cancel your subscription at any time from your account settings. Your account will remain active until the end of your current billing period, after which it will revert to the free plan.',
			category: 'account',
			tags: ['cancel', 'subscription', 'billing'],
			helpful: 35,
			notHelpful: 0,
			lastUpdated: '2024-02-19T11:45:00Z'
			},
			{
			id: 'faq14',
			question: 'Do you offer refunds?',
			answer: 'We offer a 30-day money-back guarantee for all paid plans. If you\'re not satisfied with BeamDrop, contact our support team within 30 days of your purchase for a full refund.',
			category: 'account',
			tags: ['refund', 'guarantee', 'money-back'],
			helpful: 22,
			notHelpful: 2,
			lastUpdated: '2024-02-18T13:20:00Z'
			},

			// Technical Support Category
			{
			id: 'faq15',
			question: 'Why is my upload failing?',
			answer: 'Upload failures can occur due to poor internet connection, file size limits, or browser issues. Try refreshing the page, checking your connection, or using a different browser. For large files, our resumable upload feature can help.',
			category: 'technical',
			tags: ['upload', 'failure', 'troubleshooting'],
			helpful: 31,
			notHelpful: 5,
			lastUpdated: '2024-02-20T07:20:00Z'
			},
			{
			id: 'faq16',
			question: 'Which browsers are supported?',
			answer: 'BeamDrop works on all modern browsers including Chrome, Firefox, Safari, and Edge. For the best experience, we recommend using the latest version of your preferred browser.',
			category: 'technical',
			tags: ['browser', 'compatibility', 'support'],
			helpful: 18,
			notHelpful: 1,
			lastUpdated: '2024-02-19T16:10:00Z'
			},
			{
			id: 'faq17',
			question: 'Can I use BeamDrop on mobile devices?',
			answer: 'Yes! BeamDrop is fully responsive and works great on mobile devices. You can upload, share, and download files from your smartphone or tablet using any mobile browser.',
			category: 'technical',
			tags: ['mobile', 'responsive', 'devices'],
			helpful: 44,
			notHelpful: 2,
			lastUpdated: '2024-02-18T12:30:00Z'
			}
		];

		setCategories(mockCategories);
		setFaqs(mockFAQs);
		setLoading(false);
		};

		fetchFAQData();
	}, []);

	const getCategoryIcon = (iconName) => {
		const icons = {
			HelpCircle,
			Shield,
			Zap,
			CreditCard,
			Settings,
			Users
		};
		return icons[iconName] || HelpCircle;
	};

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

	const filteredFAQs = faqs.filter(faq => {
		const matchesCategory = selectedCategory === 'all' || faq.category === selectedCategory;
		const matchesSearch = searchQuery === '' || 
		faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
		faq.answer.toLowerCase().includes(searchQuery.toLowerCase()) ||
		faq.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()));
		
		return matchesCategory && matchesSearch;
	});

	const toggleFAQ = (faqId) => {
		setExpandedFAQ(expandedFAQ === faqId ? null : faqId);
	};

	const markHelpful = (faqId, helpful) => {
		setFaqs(prev => prev.map(faq => 
		faq.id === faqId 
			? { 
				...faq, 
				helpful: helpful ? faq.helpful + 1 : faq.helpful,
				notHelpful: !helpful ? faq.notHelpful + 1 : faq.notHelpful
			}
			: faq
		));
	};

	if (loading) {
		return (
		<div className="flex items-center justify-center min-h-screen">
			<div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-600"></div>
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
			Frequently Asked Questions
			</motion.h1>
			<motion.p
			initial={{ opacity: 0, y: 20 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ delay: 0.1 }}
			className="mt-4 text-xl text-gray-600 dark:text-gray-300"
			>
			Find answers to common questions about BeamDrop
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

			{categories.map((category, index) => {
				const Icon = getCategoryIcon(category.icon);
				return (
				<motion.button
					key={category.id}
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ delay: index * 0.1 }}
					whileHover={{ scale: 1.02 }}
					whileTap={{ scale: 0.98 }}
					onClick={() => setSelectedCategory(category.id)}
					className={`p-4 rounded-lg border-2 transition-colors text-left ${
					selectedCategory === category.id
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
						<p className="text-sm text-gray-500 dark:text-gray-400">{category.count} questions</p>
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
				: categories.find(c => c.id === selectedCategory)?.name
				}
			</h2>
			<span className="text-sm text-gray-500 dark:text-gray-400">
				{filteredFAQs.length} question{filteredFAQs.length !== 1 ? 's' : ''}
			</span>
			</div>

			{filteredFAQs.length === 0 ? (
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
					key={faq.id}
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					exit={{ opacity: 0, y: -20 }}
					transition={{ delay: index * 0.05 }}
					>
					<Card>
						<CardContent className="p-0">
						<button
							onClick={() => toggleFAQ(faq.id)}
							className="w-full p-6 text-left hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
						>
							<div className="flex items-center justify-between">
							<h3 className="text-lg font-medium text-gray-900 dark:text-white pr-4">
								{faq.question}
							</h3>
							{expandedFAQ === faq.id ? (
								<ChevronUp className="h-5 w-5 text-gray-500 flex-shrink-0" />
							) : (
								<ChevronDown className="h-5 w-5 text-gray-500 flex-shrink-0" />
							)}
							</div>
						</button>
						
						<AnimatePresence>
							{expandedFAQ === faq.id && (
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
											onClick={() => markHelpful(faq.id, true)}
										>
											👍 {faq.helpful}
										</Button>
										<Button
											variant="outline"
											size="sm"
											onClick={() => markHelpful(faq.id, false)}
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
	);
};