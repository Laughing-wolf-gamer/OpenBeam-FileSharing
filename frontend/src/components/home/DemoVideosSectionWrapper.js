import { lazy, Suspense } from "react";
import { motion } from "framer-motion";
const DemoVideoSection = lazy(() => import("./DemoVideoSection"));

const DemoVideosSectionWrapper = ({ howDemoVideos, scrollRef }) => {
	if (!howDemoVideos?.enable) return null;

	const loadingFallback = (
		<div className="flex gap-6 py-2 overflow-hidden">
			{Array.from({ length: 3 }).map((_, i) => (
				<div
					key={i}
					className="min-w-[320px] max-w-xs h-80 rounded-xl bg-gray-200 dark:bg-gray-700 animate-pulse"
				/>
			))}
		</div>
	);

	return (
		<section className="py-12 sm:py-16 bg-white dark:bg-gray-800">
			<div className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-8">
				<div className="text-center mb-8">
					<h2 className="text-2xl sm:3xl font-extrabold text-gray-900 dark:text-white">
						{howDemoVideos.title}
					</h2>
					<p className="mt-4 max-w-2xl text-base sm:text-xl text-gray-600 dark:text-gray-300 mx-auto">
						{howDemoVideos.description}
					</p>
				</div>
					<div
						className="
							flex
							gap-4
							overflow-x-auto
							pb-4
							snap-x
							snap-mandatory
							scrollbar-thin
							scrollbar-thumb-gray-300
							dark:scrollbar-thumb-gray-700
							scroll-smooth
							[-webkit-overflow-scrolling:touch]
						"
					>
				
					<Suspense fallback={loadingFallback}>
						<div
							ref={scrollRef}
							className="flex flex-nowrap gap-6 py-2 cursor-grab scrollbar-thin scrollbar-thumb-gray-400/80 scrollbar-track-gray-200/80"
							style={{ WebkitOverflowScrolling: 'touch' }}
						>
							{howDemoVideos.demoVideos.map((video, index) => (
								<DemoVideoSection 
									id ={index}
									video={video} 
								/>
							))}
						</div>
					</Suspense>
				</div>
			</div>
		</section>
	);
};
export default DemoVideosSectionWrapper;