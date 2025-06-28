import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Upload, Shield, Zap, Clock, CheckCircle } from 'lucide-react';
import { Button } from '../components/ui/Button';

export const HomePage = () => {
	return (
		<div className="bg-gray-50 dark:bg-gray-900">
			{/* Hero Section */}
			<section className="pt-16 pb-24 sm:pt-24 sm:pb-32">
				<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
					<div className="lg:grid lg:grid-cols-12 lg:gap-8">
						<div className="sm:text-center md:max-w-2xl md:mx-auto lg:col-span-6 lg:text-left">
							<motion.h1
								initial={{ opacity: 0, y: 20 }}
								animate={{ opacity: 1, y: 0 }}
								transition={{ duration: 0.5 }}
								className="text-4xl font-extrabold tracking-tight text-gray-900 dark:text-white sm:text-5xl md:text-6xl"
							>
								<span className="block">Share files</span>
								<span className="block text-primary-600 dark:text-primary-500">securely & instantly</span>
							</motion.h1>
							<motion.p
								initial={{ opacity: 0, y: 20 }}
								animate={{ opacity: 1, y: 0 }}
								transition={{ duration: 0.5, delay: 0.1 }}
								className="mt-6 text-xl text-gray-600 dark:text-gray-300"
							>
								BeamDrop makes sharing files fast, easy and secure with end-to-end encryption. 
								No account required, no size limits, just drag, drop, and share.
							</motion.p>
							<motion.div
								initial={{ opacity: 0, y: 20 }}
								animate={{ opacity: 1, y: 0 }}
								transition={{ duration: 0.5, delay: 0.2 }}
								className="mt-8 sm:max-w-lg sm:mx-auto sm:text-center lg:text-left lg:mx-0"
							>
								<Link to="/upload">
									<Button
										size="lg"
										className="w-full sm:w-auto"
										leftIcon={<Upload size={20} />}
									>
										Send a File
									</Button>
								</Link>
								<p className="mt-3 text-sm text-gray-500 dark:text-gray-400">
									No registration required. Free for files up to 7GB.
								</p>
							</motion.div>
						</div>
						<div className="mt-12 relative sm:max-w-lg sm:mx-auto lg:mt-0 lg:max-w-none lg:mx-0 lg:col-span-6 lg:flex lg:items-center">
							<motion.div
								initial={{ opacity: 0, scale: 0.9 }}
								animate={{ opacity: 1, scale: 1 }}
								transition={{ duration: 0.6 }}
								className="relative mx-auto w-full rounded-lg shadow-lg lg:max-w-md"
							>
								<div className="relative block w-full bg-white dark:bg-gray-800 rounded-lg overflow-hidden">
									<img
										className="w-full"
										src="https://images.pexels.com/photos/6177645/pexels-photo-6177645.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1"
										alt="File sharing illustration"
									/>
									<div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end">
										<div className="p-6">
											<h2 className="text-white text-xl font-bold">Secure File Sharing</h2>
											<p className="text-white/80 mt-1">With end-to-end encryption</p>
										</div>
									</div>
								</div>
							</motion.div>
						</div>
					</div>
				</div>
			</section>

			{/* Features Section */}
			<section className="py-16 bg-white dark:bg-gray-800">
				<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
					<div className="text-center">
						<h2 className="text-3xl font-extrabold text-gray-900 dark:text-white sm:text-4xl">
							Why choose BeamDrop?
						</h2>
						<p className="mt-4 max-w-2xl text-xl text-gray-600 dark:text-gray-300 mx-auto">
							Simple, secure, and lightning-fast file sharing without compromises.
						</p>
					</div>

					<div className="mt-16">
						<div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
						<motion.div
							whileHover={{ y: -5 }}
							className="pt-6 rounded-lg bg-gray-50 dark:bg-gray-900"
						>
							<div className="flow-root px-6 pb-8">
							<div className="-mt-6">
								<div>
								<span className="inline-flex items-center justify-center p-3 bg-primary-500 rounded-md shadow-lg">
									<Shield className="h-6 w-6 text-white" aria-hidden="true" />
								</span>
								</div>
								<h3 className="mt-8 text-lg font-medium text-gray-900 dark:text-white">End-to-End Encryption</h3>
								<p className="mt-5 text-base text-gray-600 dark:text-gray-400">
								Your files are encrypted before they leave your device, ensuring only the recipient can access them.
								</p>
							</div>
							</div>
						</motion.div>

						<motion.div
							whileHover={{ y: -5 }}
							className="pt-6 rounded-lg bg-gray-50 dark:bg-gray-900"
						>
							<div className="flow-root px-6 pb-8">
							<div className="-mt-6">
								<div>
								<span className="inline-flex items-center justify-center p-3 bg-primary-500 rounded-md shadow-lg">
									<Zap className="h-6 w-6 text-white" aria-hidden="true" />
								</span>
								</div>
								<h3 className="mt-8 text-lg font-medium text-gray-900 dark:text-white">Lightning Fast</h3>
								<p className="mt-5 text-base text-gray-600 dark:text-gray-400">
								Upload and share files in seconds, with optimized transfer speeds and instant links.
								</p>
							</div>
							</div>
						</motion.div>

						<motion.div
							whileHover={{ y: -5 }}
							className="pt-6 rounded-lg bg-gray-50 dark:bg-gray-900"
						>
							<div className="flow-root px-6 pb-8">
							<div className="-mt-6">
								<div>
								<span className="inline-flex items-center justify-center p-3 bg-primary-500 rounded-md shadow-lg">
									<Clock className="h-6 w-6 text-white" aria-hidden="true" />
								</span>
								</div>
								<h3 className="mt-8 text-lg font-medium text-gray-900 dark:text-white">Auto-Expiring Links</h3>
								<p className="mt-5 text-base text-gray-600 dark:text-gray-400">
								Set your files to automatically expire after a set time or number of downloads.
								</p>
							</div>
							</div>
						</motion.div>
						</div>
					</div>
				</div>
			</section>

			{/* How It Works Section */}
			<section className="py-16 bg-gray-50 dark:bg-gray-900">
				<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
					<div className="text-center">
						<h2 className="text-3xl font-extrabold text-gray-900 dark:text-white sm:text-4xl">
						How It Works
						</h2>
						<p className="mt-4 max-w-2xl text-xl text-gray-600 dark:text-gray-300 mx-auto">
						Sharing files has never been easier. Just three simple steps.
						</p>
					</div>

					<div className="mt-16">
						<div className="relative">
							<div className="absolute inset-0 flex items-center" aria-hidden="true">
								<div className="w-full border-t border-gray-300 dark:border-gray-700"></div>
							</div>
							<div className="relative flex justify-center">
								<span className="px-3 bg-gray-50 dark:bg-gray-900 text-lg font-medium text-gray-900 dark:text-white">
								Simple steps
								</span>
							</div>
						</div>

						<div className="mt-8 max-w-lg mx-auto grid gap-5 lg:grid-cols-3 lg:max-w-none">
							<motion.div
								initial={{ opacity: 0, y: 20 }}
								whileInView={{ opacity: 1, y: 0 }}
								transition={{ duration: 0.5 }}
								viewport={{ once: true }}
								className="flex flex-col rounded-lg shadow-lg overflow-hidden"
							>
								<div className="flex-1 bg-white dark:bg-gray-800 p-6 flex flex-col justify-between">
								<div className="flex-1">
									<div className="flex items-center">
									<span className="h-10 w-10 rounded-full bg-primary-500 flex items-center justify-center text-white text-lg font-bold">
										1
									</span>
									<p className="ml-3 text-xl font-semibold text-gray-900 dark:text-white">Upload</p>
									</div>
									<p className="mt-4 text-base text-gray-600 dark:text-gray-300">
									Drag and drop your files or select them from your device. Set optional expiration and password.
									</p>
								</div>
								</div>
							</motion.div>

							<motion.div
								initial={{ opacity: 0, y: 20 }}
								whileInView={{ opacity: 1, y: 0 }}
								transition={{ duration: 0.5, delay: 0.1 }}
								viewport={{ once: true }}
								className="flex flex-col rounded-lg shadow-lg overflow-hidden"
							>
								<div className="flex-1 bg-white dark:bg-gray-800 p-6 flex flex-col justify-between">
								<div className="flex-1">
									<div className="flex items-center">
									<span className="h-10 w-10 rounded-full bg-primary-500 flex items-center justify-center text-white text-lg font-bold">
										2
									</span>
									<p className="ml-3 text-xl font-semibold text-gray-900 dark:text-white">Share</p>
									</div>
									<p className="mt-4 text-base text-gray-600 dark:text-gray-300">
									Get a secure link or QR code to share with your recipients through any communication channel.
									</p>
								</div>
								</div>
							</motion.div>

							<motion.div
								initial={{ opacity: 0, y: 20 }}
								whileInView={{ opacity: 1, y: 0 }}
								transition={{ duration: 0.5, delay: 0.2 }}
								viewport={{ once: true }}
								className="flex flex-col rounded-lg shadow-lg overflow-hidden"
							>
								<div className="flex-1 bg-white dark:bg-gray-800 p-6 flex flex-col justify-between">
								<div className="flex-1">
									<div className="flex items-center">
									<span className="h-10 w-10 rounded-full bg-primary-500 flex items-center justify-center text-white text-lg font-bold">
										3
									</span>
									<p className="ml-3 text-xl font-semibold text-gray-900 dark:text-white">Download</p>
									</div>
									<p className="mt-4 text-base text-gray-600 dark:text-gray-300">
									Recipients access the files through the secure link, enter password if set, and download.
									</p>
								</div>
								</div>
							</motion.div>
						</div>
					</div>
				</div>
			</section>

			{/* CTA Section */}
			<section className="bg-primary-700 dark:bg-primary-900">
				<div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:py-16 lg:px-8 lg:flex lg:items-center lg:justify-between">
					<h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
						<span className="block">Ready to get started?</span>
						<span className="block text-primary-300">Share your first file today.</span>
					</h2>
					<div className="mt-8 flex lg:mt-0 lg:flex-shrink-0">
						<div className="inline-flex rounded-md shadow">
						<Link to="/upload">
							<Button
							size="lg"
							className="bg-white text-primary-700 hover:bg-gray-100"
							leftIcon={<Upload size={20} />}
							>
							Upload Now
							</Button>
						</Link>
						</div>
						<div className="ml-3 inline-flex rounded-md shadow">
						<Link to="/signup">
							<Button
								variant="outline"
								size="lg"
								className="border-white text-white hover:bg-primary-600"
							>
								Sign Up Free
							</Button>
						</Link>
						</div>
					</div>
				</div>
			</section>

			{/* Testimonials Section */}
			<section className="py-16 bg-white dark:bg-gray-800 overflow-hidden">
				<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
				<div className="text-center">
					<h2 className="text-3xl font-extrabold text-gray-900 dark:text-white sm:text-4xl">
					Trusted by thousands
					</h2>
					<p className="mt-4 max-w-2xl text-xl text-gray-600 dark:text-gray-300 mx-auto">
					See what our users have to say about BeamDrop.
					</p>
				</div>
				<div className="mt-16 grid gap-8 lg:grid-cols-3">
					<motion.div
					whileHover={{ y: -5 }}
					className="bg-gray-50 dark:bg-gray-900 rounded-lg shadow-md p-6"
					>
					<div className="flex items-center mb-4">
						<div className="h-12 w-12 rounded-full bg-gradient-to-r from-purple-500 to-indigo-600 flex items-center justify-center text-white font-bold">
						JD
						</div>
						<div className="ml-4">
						<h4 className="text-lg font-bold text-gray-900 dark:text-white">John Doe</h4>
						<p className="text-gray-600 dark:text-gray-400">Designer</p>
						</div>
					</div>
					<p className="text-gray-700 dark:text-gray-300">
						"BeamDrop has been a game-changer for sharing design files with clients. The ability to set passwords
						and expirations gives me peace of mind when sharing sensitive work."
					</p>
					<div className="mt-4 flex">
						{[1, 2, 3, 4, 5].map((star) => (
						<CheckCircle key={star} className="h-5 w-5 text-primary-500" />
						))}
					</div>
					</motion.div>

					<motion.div
					whileHover={{ y: -5 }}
					className="bg-gray-50 dark:bg-gray-900 rounded-lg shadow-md p-6"
					>
					<div className="flex items-center mb-4">
						<div className="h-12 w-12 rounded-full bg-gradient-to-r from-pink-500 to-rose-500 flex items-center justify-center text-white font-bold">
						SS
						</div>
						<div className="ml-4">
						<h4 className="text-lg font-bold text-gray-900 dark:text-white">Sarah Smith</h4>
						<p className="text-gray-600 dark:text-gray-400">Developer</p>
						</div>
					</div>
					<p className="text-gray-700 dark:text-gray-300">
						"I use BeamDrop daily to share code and assets with my team. The encryption gives us confidence when
						sharing proprietary work, and the UX is simply unmatched."
					</p>
					<div className="mt-4 flex">
						{[1, 2, 3, 4, 5].map((star) => (
						<CheckCircle key={star} className="h-5 w-5 text-primary-500" />
						))}
					</div>
					</motion.div>

					<motion.div
					whileHover={{ y: -5 }}
					className="bg-gray-50 dark:bg-gray-900 rounded-lg shadow-md p-6"
					>
					<div className="flex items-center mb-4">
						<div className="h-12 w-12 rounded-full bg-gradient-to-r from-amber-500 to-orange-600 flex items-center justify-center text-white font-bold">
						MB
						</div>
						<div className="ml-4">
						<h4 className="text-lg font-bold text-gray-900 dark:text-white">Michael Brown</h4>
						<p className="text-gray-600 dark:text-gray-400">Teacher</p>
						</div>
					</div>
					<p className="text-gray-700 dark:text-gray-300">
						"As an educator, I needed a simple way to share lecture materials with my students. BeamDrop's simplicity
						and reliability made it the perfect solution for our classroom."
					</p>
					<div className="mt-4 flex">
						{[1, 2, 3, 4, 5].map((star) => (
						<CheckCircle key={star} className="h-5 w-5 text-primary-500" />
						))}
					</div>
					</motion.div>
				</div>
				</div>
			</section>
		</div>
	);
};