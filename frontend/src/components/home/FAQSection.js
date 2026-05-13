import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, ChevronUp, HelpCircle, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';

const FAQSection = () => {
	const faqs = useMemo(
		() => [
			{
				id: 'upload-limit',
				q: 'How large can my uploads be?',
				a: 'OpenBeam supports large uploads (up to 100GB). If you hit a limit, try splitting files or uploading a folder as a zip.',
			},
			{
				id: 'link-expiry',
				q: 'Do download links expire?',
				a: 'Yes. You can use expiring links to reduce risk and control access to your shared files.',
			},
			{
				id: 'password',
				q: 'Can I protect a link with a password?',
				a: 'Yes. Add password protection to prevent unauthorized access to shared files.',
			},
			{
				id: 'preview',
				q: 'Can people preview files before downloading?',
				a: 'For supported types, OpenBeam provides previews (like images/media) so recipients can confirm the file before downloading.',
			}
		],
		[]
	);

	const [openId, setOpenId] = useState(faqs[0]?.id || null);

	return (
		<section className="relative z-10 py-12 sm:py-16 bg-gray-50 dark:bg-gray-900">
			<div className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-8">
				<div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
					<div>
						<h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white">
							FAQs
						</h2>
						<p className="mt-2 max-w-2xl text-base sm:text-lg text-gray-600 dark:text-gray-300">
							Quick answers to common questions.
						</p>
					</div>

					<Link
						to="/faq"
						className="inline-flex items-center gap-2 text-sm font-medium text-primary-700 dark:text-primary-300 hover:underline"
						aria-label="View all frequently asked questions"
						title="View all FAQs"
					>
						View all FAQs <ArrowUpRight className="h-4 w-4" />
					</Link>
				</div>

				<div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
					<div className="lg:col-span-4">
						<div className="rounded-lg bg-white dark:bg-gray-800 shadow-lg p-6">
							<div className="flex items-center gap-3">
								<span className="h-10 w-10 rounded-full bg-primary-500 flex items-center justify-center text-white">
									<HelpCircle className="h-5 w-5" />
								</span>
								<div>
									<p className="text-base font-semibold text-gray-900 dark:text-white">Need more help?</p>
									<p className="text-sm text-gray-600 dark:text-gray-300">Browse the full FAQ for more details.</p>
								</div>
							</div>
						</div>
					</div>

					<div className="lg:col-span-8">
						<div className="rounded-lg bg-white dark:bg-gray-800 shadow-lg overflow-hidden">
							{faqs.map((item, index) => {
								const isOpen = openId === item.id;
								return (
									<div key={item.id} className={index === 0 ? '' : 'border-t border-gray-200 dark:border-gray-700'}>
										<button
											type="button"
											onClick={() => setOpenId(isOpen ? null : item.id)}
											className="w-full px-6 py-5 text-left hover:bg-gray-50 dark:hover:bg-gray-900/30 transition-colors"
											aria-expanded={isOpen}
											aria-controls={`home-faq-panel-${item.id}`}
										>
											<div className="flex items-center justify-between gap-4">
												<p className="text-base sm:text-lg font-medium text-gray-900 dark:text-white">
													{item.q}
												</p>
												{isOpen ? (
													<ChevronUp className="h-5 w-5 text-gray-500 flex-shrink-0" />
												) : (
													<ChevronDown className="h-5 w-5 text-gray-500 flex-shrink-0" />
												)}
											</div>
										</button>

										<AnimatePresence initial={false}>
											{isOpen && (
												<motion.div
													id={`home-faq-panel-${item.id}`}
													initial={{ height: 0, opacity: 0 }}
													animate={{ height: 'auto', opacity: 1 }}
													exit={{ height: 0, opacity: 0 }}
													transition={{ duration: 0.2 }}
													className="overflow-hidden"
												>
													<div className="px-6 pb-6">
														<p className="text-sm sm:text-base text-gray-600 dark:text-gray-300 leading-relaxed">
															{item.a}
														</p>
													</div>
												</motion.div>
											)}
										</AnimatePresence>
									</div>
								);
							})}
						</div>
					</div>
				</div>
			</div>
		</section>
	);
};

export default FAQSection;
