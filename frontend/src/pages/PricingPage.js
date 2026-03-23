import React from 'react';
import { motion } from 'framer-motion';
import { Check, Shield, Zap, HardDrive, Clock, Users, Star, Crown } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { isBrowser } from '../utils/browser';

const features = {
	free: [
		'Upload files up to 2GB',
		'7 days file retention',
		'Basic encryption',
		'Email support',
		'Share files with anyone',
		'No registration required'
	],
	pro: [
		'Upload files up to 10GB',
		'30 days file retention',
		'Advanced encryption',
		'Priority support',
		'Transfer history',
		'Custom branding',
		'Password protection',
		'Download tracking'
	],
	team: [
		'Upload files up to 20GB',
		'90 days file retention',
		'Enterprise-grade security',
		'24/7 dedicated support',
		'Team management',
		'API access',
		'Audit logs',
		'Custom integration',
		'Unlimited transfers'
	]
};

export const PricingPage = () => {
	return (
		<div className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
			<div className="text-center">
				<motion.h1
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					className="text-4xl font-extrabold text-gray-900 dark:text-white sm:text-5xl"
				>
					Choose Your Plan
				</motion.h1>
				<motion.p
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ delay: 0.1 }}
					className="mt-4 text-xl text-gray-600 dark:text-gray-300"
				>
					Simple, transparent pricing for everyone
				</motion.p>
			</div>

			<div className="mt-16 grid grid-cols-1 gap-8 lg:grid-cols-3">
				{/* Free Plan */}
				<motion.div
					initial={{ opacity: 0, scale: 0.9 }}
					animate={{ opacity: 1, scale: 1 }}
					transition={{ duration: 0.3 }}
				>
					<Card className="relative h-full">
						<CardHeader>
							<CardTitle className="flex items-center text-2xl">
								<Shield className="h-6 w-6 mr-2 text-primary-600" />
								Free
							</CardTitle>
							<div className="mt-4">
								<span className="text-4xl font-bold text-gray-900 dark:text-white">$0</span>
								<span className="text-gray-500 dark:text-gray-400">/month</span>
							</div>
							<p className="mt-2 text-gray-600 dark:text-gray-300">
								Perfect for occasional use
							</p>
						</CardHeader>
						<CardContent>
							<ul className="space-y-4">
								{features.free.map((feature, index) => (
									<motion.li
										key={index}
										initial={{ opacity: 0, x: -20 }}
										animate={{ opacity: 1, x: 0 }}
										transition={{ delay: index * 0.1 }}
										className="flex items-center"
									>
										<Check className="h-5 w-5 text-success-500 mr-2" />
										<span className="text-gray-700 dark:text-gray-300">{feature}</span>
									</motion.li>
								))}
							</ul>
							<Button
								variant="outline"
								fullWidth
								className="mt-8"
								onClick={() => {
									if(!isBrowser) return;
									window.location.href = '/signup'
								}}
							>
								Get Started
							</Button>
						</CardContent>
					</Card>
				</motion.div>

				{/* Pro Plan */}
				<motion.div
					initial={{ opacity: 0, scale: 0.9 }}
					animate={{ opacity: 1, scale: 1 }}
					transition={{ duration: 0.3, delay: 0.1 }}
				>
				<Card className="relative h-full border-primary-500 dark:border-primary-400">
					<div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
						<span className="bg-primary-500 text-white px-4 py-1 rounded-full text-sm font-medium">
							Most Popular
						</span>
					</div>
					<CardHeader>
						<CardTitle className="flex items-center text-2xl">
							<Star className="h-6 w-6 mr-2 text-primary-600" />
							Pro
						</CardTitle>
						<div className="mt-4">
							<span className="text-4xl font-bold text-gray-900 dark:text-white">$9.99</span>
							<span className="text-gray-500 dark:text-gray-400">/month</span>
						</div>
						<p className="mt-2 text-gray-600 dark:text-gray-300">
							For power users and professionals
						</p>
					</CardHeader>
					<CardContent>
						<ul className="space-y-4">
							{features.pro.map((feature, index) => (
								<motion.li
									key={index}
									initial={{ opacity: 0, x: -20 }}
									animate={{ opacity: 1, x: 0 }}
									transition={{ delay: index * 0.1 }}
									className="flex items-center"
								>
									<Check className="h-5 w-5 text-success-500 mr-2" />
									<span className="text-gray-700 dark:text-gray-300">{feature}</span>
								</motion.li>
							))}
						</ul>
						<Button
							fullWidth
							className="mt-8"
							onClick={() => {
								if(!isBrowser) return;
								window.location.href = '/signup?plan=pro'
							}}
						>
							Upgrade to Pro
						</Button>
					</CardContent>
				</Card>
				</motion.div>

				{/* Team Plan */}
				<motion.div
					initial={{ opacity: 0, scale: 0.9 }}
					animate={{ opacity: 1, scale: 1 }}
					transition={{ duration: 0.3, delay: 0.2 }}
				>
					<Card className="relative h-full">
						<CardHeader>
							<CardTitle className="flex items-center text-2xl">
								<Crown className="h-6 w-6 mr-2 text-primary-600" />
								Team
							</CardTitle>
							<div className="mt-4">
								<span className="text-4xl font-bold text-gray-900 dark:text-white">$29.99</span>
								<span className="text-gray-500 dark:text-gray-400">/month</span>
							</div>
							<p className="mt-2 text-gray-600 dark:text-gray-300">
								For teams and businesses
							</p>
						</CardHeader>
						<CardContent>
							<ul className="space-y-4">
								{features.team.map((feature, index) => (
									<motion.li
										key={index}
										initial={{ opacity: 0, x: -20 }}
										animate={{ opacity: 1, x: 0 }}
										transition={{ delay: index * 0.1 }}
										className="flex items-center"
									>
										<Check className="h-5 w-5 text-success-500 mr-2" />
										<span className="text-gray-700 dark:text-gray-300">{feature}</span>
									</motion.li>
								))}
							</ul>
							<Button
								variant="outline"
								fullWidth
								className="mt-8"
								onClick={() => {
									if(!isBrowser) return;
									window.location.href = '/signup?plan=team'
								}}
							>
								Contact Sales
							</Button>
						</CardContent>
					</Card>
				</motion.div>
			</div>

			{/* Features Comparison */}
			<div className="mt-24">
				<h2 className="text-3xl font-bold text-gray-900 dark:text-white text-center mb-12">
					Compare Features
				</h2>
				<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
					<motion.div
						initial={{ opacity: 0, y: 20 }}
						whileInView={{ opacity: 1, y: 0 }}
						viewport={{ once: true }}
						className="text-center"
					>
						<div className="bg-primary-100 dark:bg-primary-900/20 rounded-lg p-6 h-full">
							<HardDrive className="h-12 w-12 text-primary-600 mx-auto mb-4" />
							<h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
								Storage Capacity
							</h3>
							<p className="text-gray-600 dark:text-gray-300">
								Store and transfer files up to 20GB with our Team plan
							</p>
						</div>
					</motion.div>

					<motion.div
						initial={{ opacity: 0, y: 20 }}
						whileInView={{ opacity: 1, y: 0 }}
						viewport={{ once: true }}
						transition={{ delay: 0.1 }}
						className="text-center"
					>
						<div className="bg-primary-100 dark:bg-primary-900/20 rounded-lg p-6 h-full">
							<Clock className="h-12 w-12 text-primary-600 mx-auto mb-4" />
							<h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
								Extended Retention
							</h3>
							<p className="text-gray-600 dark:text-gray-300">
								Keep your files available for up to 90 days
							</p>
						</div>
					</motion.div>

					<motion.div
						initial={{ opacity: 0, y: 20 }}
						whileInView={{ opacity: 1, y: 0 }}
						viewport={{ once: true }}
						transition={{ delay: 0.2 }}
						className="text-center"
					>
						<div className="bg-primary-100 dark:bg-primary-900/20 rounded-lg p-6 h-full">
							<Shield className="h-12 w-12 text-primary-600 mx-auto mb-4" />
							<h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
								Enhanced Security
							</h3>
							<p className="text-gray-600 dark:text-gray-300">
								Enterprise-grade encryption and security features
							</p>
						</div>
					</motion.div>

					<motion.div
						initial={{ opacity: 0, y: 20 }}
						whileInView={{ opacity: 1, y: 0 }}
						viewport={{ once: true }}
						transition={{ delay: 0.3 }}
						className="text-center"
					>
						<div className="bg-primary-100 dark:bg-primary-900/20 rounded-lg p-6 h-full">
							<Users className="h-12 w-12 text-primary-600 mx-auto mb-4" />
							<h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
								Team Collaboration
							</h3>
							<p className="text-gray-600 dark:text-gray-300">
								Manage team access and track file sharing
							</p>
						</div>
					</motion.div>
				</div>
			</div>

			{/* FAQ Section */}
			<div className="mt-24">
				<h2 className="text-3xl font-bold text-gray-900 dark:text-white text-center mb-12">
					Frequently Asked Questions
				</h2>
				<div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
					{[
						{
							q: "What happens when my files expire?",
							a: "Files are automatically deleted from our servers after the retention period. Pro and Team plans offer extended retention periods."
						},
						{
							q: "Can I upgrade or downgrade my plan?",
							a: "Yes, you can change your plan at any time. Changes take effect immediately, and we'll prorate any payments."
						},
						{
							q: "Is my data secure?",
							a: "Yes, we use end-to-end encryption and follow industry best practices for security. Team plans include additional security features."
						},
						{
							q: "Do you offer refunds?",
							a: "Yes, we offer a 30-day money-back guarantee if you're not satisfied with our service."
						}
					].map((faq, index) => (
						<motion.div
							key={index}
							initial={{ opacity: 0, y: 20 }}
							whileInView={{ opacity: 1, y: 0 }}
							viewport={{ once: true }}
							transition={{ delay: index * 0.1 }}
							className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm"
						>
							<h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
								{faq.q}
							</h3>
							<p className="text-gray-600 dark:text-gray-300">
								{faq.a}
							</p>
						</motion.div>
					))}
				</div>
			</div>

			{/* CTA Section */}
			<div className="mt-24 text-center">
				<h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
					Ready to get started?
				</h2>
				<p className="text-xl text-gray-600 dark:text-gray-300 mb-8">
					Choose the plan that's right for you and start sharing files securely today.
				</p>
				<div className="flex justify-center space-x-4">
					<Button
						size="lg"
						onClick={() => {
							if(!isBrowser) return;
							window.location.href = '/signup'
						}}
					>
						Sign Up Now
					</Button>
					<Button
						variant="outline"
						size="lg"
						onClick={() => {
							if(!isBrowser) return;
							window.location.href = '/contact'
						}}
					>
						Contact Sales
					</Button>
				</div>
			</div>
		</div>
	);
};