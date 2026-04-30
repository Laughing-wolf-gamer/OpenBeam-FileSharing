import { lazy, Suspense } from "react";
import logger from "../../utils/logger.utils";
const FeatureCard = lazy(() => import("./FeatureCard"));


const WhyChooseUsSection = ({ whyChooseUs }) => {
	logger.info("Rendering WhyChooseUsSection with features:", whyChooseUs);
	if (!whyChooseUs.length) return null;
	return (
		<section className="relative z-10 py-12 sm:py-16 bg-white dark:bg-gray-800">
			<div className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-8">
				<div className="text-center">
					<h3 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white">
						Why choose OpenBeam?
					</h3>
					<p className="mt-4 max-w-2xl text-base sm:text-xl text-gray-600 dark:text-gray-300 mx-auto">
						Simple, secure, and lightning-fast file sharing without compromises.
					</p>
				</div>
				<div className="flex pt-4 flex-wrap items-center justify-center gap-6">
					<Suspense fallback={
						<div className="mt-10 grid grid-cols-1 sm:grid-cols-2 gap-8">
							{[...Array(4)].map((_, i) => (
								<div
									key={i}
									className="p-6 rounded-2xl border border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-900 animate-pulse"
								>
									<div className="h-5 w-32 bg-gray-300 dark:bg-gray-700 rounded mb-4"></div>
									<div className="h-4 w-48 bg-gray-200 dark:bg-gray-800 rounded mb-3"></div>
									<div className="h-4 w-40 bg-gray-200 dark:bg-gray-800 rounded mb-3"></div>
									<div className="h-4 w-28 bg-gray-200 dark:bg-gray-800 rounded"></div>
								</div>
							))}
						</div>
					}>
						{whyChooseUs.map((feature, index) => {
							return(
								<FeatureCard key={index} feature={feature} index={index} />
							)
						})}
					</Suspense>
				</div>
			</div>
		</section>
	);
};
export default WhyChooseUsSection;