import {motion} from 'framer-motion';

const HowItWorksSection = ({ howItWorks }) => {
	if (!howItWorks.length) return null;
	return (
		<section id='how-it-works' className="relative z-10 py-12 sm:py-16 bg-gray-50 dark:bg-gray-900">
			<div className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-8">
				<div className="text-center">
					<h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white">
						How It Works
					</h2>
					<p className="mt-4 max-w-2xl text-base sm:text-xl text-gray-600 dark:text-gray-300 mx-auto">
						Sharing files has never been easier. Just four simple steps.
					</p>
				</div>
				<div className="flex pt-4 flex-wrap items-center justify-center gap-6">
					{howItWorks.map((step, index) => (
						<motion.div
							key={index}
							initial={{ opacity: 0, y: 20 }}
							whileInView={{ opacity: 1, y: 0 }}
							whileHover={{ scale: 1.04, boxShadow: '0 8px 32px rgba(99,102,241,0.12)' }}
							transition={{ duration: 0.5, delay: index * 0.1 }}
							viewport={{ once: true }}
							className="flex w-max flex-col rounded-lg shadow-lg overflow-hidden bg-white dark:bg-gray-800 cursor-pointer"
						>
							<div className="flex-1 p-6 flex flex-col justify-between">
								<div className="flex-1">
									<div className="flex items-center">
										<span className="h-8 w-8 sm:h-10 sm:w-10 rounded-full bg-primary-500 flex items-center justify-center text-white text-base sm:text-lg font-bold">
											{index + 1}
										</span>
										<p className="ml-3 text-base sm:text-xl font-semibold text-gray-900 dark:text-white">{step.title}</p>
									</div>
									<p className="mt-4 text-sm sm:text-base text-gray-600 dark:text-gray-300">{step.description}</p>
								</div>
							</div>
						</motion.div>
					))}
				</div>
			</div>
		</section>
	);
};
export default HowItWorksSection;