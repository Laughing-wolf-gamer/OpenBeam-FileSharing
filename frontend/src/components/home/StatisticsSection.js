import { lazy, Suspense } from "react";
const StatisticCard = lazy(() => import("./StatisticCard"));




const StatisticsSection = ({ statistics }) => {
	if (!statistics.length) return null;
	return (
		<section className="py-12 sm:py-16 max-w-7xl bg-white dark:bg-gray-800">
			<div className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-8">
				<div className="text-center">
					<h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white">
						Platform Statistics
					</h2>
					<p className="mt-4 max-w-2xl text-base sm:text-xl text-gray-600 dark:text-gray-300 mx-auto">
						Thousands of users rely on OpenBeam every day to transfer files securely. Our system is built to deliver consistent performance and dependable service.
					</p>
				</div>
				<div className="mt-8 flex flex-wrap lg:flex-row justify-between items-center gap-8 text-center">
					<Suspense fallback={<div>Loading Stats...</div>}>
						{statistics.map((stat, index) => (
								<StatisticCard key={index} stat={stat} index={index} />
							))}
					</Suspense>
				</div>
			</div>
		</section>
	);
};

export default StatisticsSection;